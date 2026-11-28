import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createPseudonymizer,
  main,
  pseudonymizePr,
  pseudonymizePrs,
  pseudonymizeTitle,
  renumberPrs,
  PULLS_URL,
  type Paths,
  type RawPr,
} from "./pseudonymize-demo-data";

// Fake logins only. Real ones never belong in the tests.
function makePr(overrides: Partial<RawPr> = {}): RawPr {
  return {
    number: 500,
    title: "Fix a bug",
    url: "https://github.com/rails/rails/pull/500",
    createdAt: "2026-01-01T00:00:00Z",
    isDraft: false,
    author: { login: "alice", url: "https://github.com/alice" },
    reviews: { nodes: [{ state: "APPROVED", author: { login: "bob" } }] },
    reviewRequests: { nodes: [{ requestedReviewer: { login: "carol" } }] },
    ...overrides,
  } as RawPr;
}

describe("createPseudonymizer", () => {
  it("gives the same login the same pseudonym and different logins different ones", () => {
    const p = createPseudonymizer();
    expect(p.pseudonym("alice")).toBe("user-001");
    expect(p.pseudonym("bob")).toBe("user-002");
    expect(p.pseudonym("alice")).toBe("user-001");
    expect(p.toJSON()).toEqual({ alice: "user-001", bob: "user-002" });
  });

  it("reuses an existing map and continues after its highest number", () => {
    const p = createPseudonymizer({ alice: "user-007", bob: "user-002", odd: "not-a-user" });
    expect(p.pseudonym("alice")).toBe("user-007");
    expect(p.pseudonym("dave")).toBe("user-008");
  });

  it("does not change the map it was given", () => {
    const existing = { alice: "user-001" };
    createPseudonymizer(existing).pseudonym("bob");
    expect(existing).toEqual({ alice: "user-001" });
  });
});

describe("pseudonymizeTitle", () => {
  const p = createPseudonymizer({ alice: "user-001" });

  it("replaces @handles", () => {
    expect(pseudonymizeTitle("Thanks @alice and @bob-2", p.pseudonym)).toBe(
      "Thanks @user-001 and @user-002",
    );
  });

  it.each([
    "Preserve unsafe status in `SafeBuffer#encode`, `-@`, and `+@`",
    "Add @ to blocklist",
    "Email me at someone@example",
    "No handles here",
  ])("leaves %j unchanged", (title) => {
    expect(pseudonymizeTitle(title, p.pseudonym)).toBe(title);
  });
});

describe("pseudonymizePr", () => {
  it("replaces logins, blanks the author URL and points url at the PR list", () => {
    const p = createPseudonymizer();
    const result = pseudonymizePr(makePr({ title: "Ping @alice" }), p.pseudonym);

    expect(result.author).toEqual({ login: "user-001", url: "" });
    expect(result.title).toBe("Ping @user-001");
    expect(result.reviews.nodes[0]).toEqual({ state: "APPROVED", author: { login: "user-002" } });
    expect(result.reviewRequests.nodes[0].requestedReviewer).toEqual({ login: "user-003" });
    expect(result.url).toBe(PULLS_URL);
    expect(result.isDraft).toBe(false);
  });

  it("keeps null authors, null reviewers and Team reviewers as they are", () => {
    const p = createPseudonymizer();
    const result = pseudonymizePr(
      makePr({
        author: null,
        reviews: { nodes: [{ author: null }] },
        reviewRequests: {
          nodes: [{ requestedReviewer: null }, { requestedReviewer: { name: "core" } }],
        },
      }),
      p.pseudonym,
    );

    expect(result.author).toBeNull();
    expect(result.reviews.nodes[0].author).toBeNull();
    expect(result.reviewRequests.nodes[0].requestedReviewer).toBeNull();
    expect(result.reviewRequests.nodes[1].requestedReviewer).toEqual({ name: "core" });
    expect(p.toJSON()).toEqual({});
  });

  it("does not change the input PR", () => {
    const pr = makePr();
    const copy = structuredClone(pr);
    pseudonymizePr(pr, createPseudonymizer().pseudonym);
    expect(pr).toEqual(copy);
  });
});

describe("renumberPrs", () => {
  it("numbers from 111, oldest createdAt first, keeping the array order", () => {
    const prs = [
      makePr({ number: 900, createdAt: "2026-03-01T00:00:00Z" }),
      makePr({ number: 800, createdAt: "2026-01-01T00:00:00Z" }),
      makePr({ number: 700, createdAt: "2026-02-01T00:00:00Z" }),
    ];
    expect(renumberPrs(prs).map((pr) => pr.number)).toEqual([113, 111, 112]);
  });

  it("breaks createdAt ties by the original number", () => {
    const prs = [makePr({ number: 20 }), makePr({ number: 10 })];
    expect(renumberPrs(prs).map((pr) => pr.number)).toEqual([112, 111]);
  });
});

describe("pseudonymizePrs", () => {
  it("returns PRs with no original login or number left in them", () => {
    const prs = [
      makePr({ number: 59971, title: "Thanks @carol" }),
      makePr({ number: 59967, author: { login: "bob", url: "https://github.com/bob" } }),
    ];
    const { prs: result, map } = pseudonymizePrs(prs);
    const json = JSON.stringify(result);

    for (const login of ["alice", "bob", "carol"]) {
      expect(json).not.toContain(login);
    }
    expect(json).not.toContain("59971");
    expect(json).not.toContain("59967");
    expect(Object.keys(map).sort()).toEqual(["alice", "bob", "carol"]);
  });
});

describe("main", () => {
  let dir: string;
  let paths: Paths;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "pseudonymize-"));
    paths = {
      input: join(dir, "input.json"),
      metadataIn: join(dir, "metadata-in.json"),
      map: join(dir, "map.json"),
      output: join(dir, "out", "pull-requests.json"),
      metadataOut: join(dir, "out", "metadata.json"),
    };
    await writeFile(paths.input, JSON.stringify([makePr()]));
    await writeFile(paths.metadataIn, JSON.stringify({ source: "rails/rails", fetched: 1 }));
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(dir, { recursive: true, force: true });
  });

  const readJson = async (path: string): Promise<unknown> =>
    JSON.parse(await readFile(path, "utf8"));

  it("writes the PRs, metadata and a new map when no map exists", async () => {
    await main(paths);

    // The PR file is minified (one line); the map stays readable.
    expect((await readFile(paths.output, "utf8")).trim()).not.toContain("\n");
    expect(await readFile(paths.map, "utf8")).toContain("\n");

    const prs = (await readJson(paths.output)) as RawPr[];
    expect(prs[0].author).toEqual({ login: "user-001", url: "" });
    expect(prs[0].number).toBe(111);
    expect(await readJson(paths.metadataOut)).toEqual({ source: "rails/rails", fetched: 1 });
    expect(await readJson(paths.map)).toEqual({
      alice: "user-001",
      bob: "user-002",
      carol: "user-003",
    });
  });

  it("reuses an existing map", async () => {
    await writeFile(paths.map, JSON.stringify({ alice: "user-042" }));
    await main(paths);

    const prs = (await readJson(paths.output)) as RawPr[];
    expect(prs[0].author?.login).toBe("user-042");
    expect(prs[0].reviews.nodes[0].author?.login).toBe("user-043");
  });

  it("stops if the map file exists but cannot be read", async () => {
    await writeFile(paths.map, "not json");
    await expect(main(paths)).rejects.toThrow(SyntaxError);
  });
});

// Checks the real generated file, so a re-run that leaks data fails the tests.
// The real-to-pseudonym map is not committed, so this checks the output's shape
// instead of searching for real logins.
describe("public/demo/pull-requests.json", async () => {
  const prs = JSON.parse(
    await readFile(join(process.cwd(), "public/demo/pull-requests.json"), "utf8"),
  ) as RawPr[];
  const PSEUDONYM = /^user-\d{3,}$/;

  it("has PRs", () => {
    expect(prs.length).toBeGreaterThan(0);
  });

  it("only has pseudonyms as logins", () => {
    for (const pr of prs) {
      if (pr.author) expect(pr.author.login).toMatch(PSEUDONYM);
      for (const { author } of pr.reviews.nodes) {
        if (author?.login) expect(author.login).toMatch(PSEUDONYM);
      }
      for (const { requestedReviewer } of pr.reviewRequests.nodes) {
        if (requestedReviewer?.login) expect(requestedReviewer.login).toMatch(PSEUDONYM);
      }
    }
  });

  it("only has pseudonyms as @handles in titles", () => {
    for (const pr of prs) {
      for (const [, login] of pr.title.matchAll(/(?<![A-Za-z0-9_])@([A-Za-z0-9][A-Za-z0-9-]*)/g)) {
        expect(login).toMatch(PSEUDONYM);
      }
    }
  });

  it("has no profile or PR links", () => {
    for (const pr of prs) {
      expect(pr.url).toBe(PULLS_URL);
      if (pr.author) expect(pr.author.url).toBe("");
    }
  });

  it("numbers PRs 111, 112, ... with no gaps or duplicates", () => {
    const numbers = prs.map((pr) => pr.number).sort((a, b) => a - b);
    expect(numbers).toEqual(prs.map((_, i) => 111 + i));
  });
});
