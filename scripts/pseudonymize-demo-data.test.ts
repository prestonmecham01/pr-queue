import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RawPr, RequestedReviewer } from "../src/data/github-types";
import {
  createPseudonymizer,
  main,
  pseudonymizePr,
  pseudonymizePrs,
  pseudonymizeTitle,
  renumberPrs,
  PULLS_URL,
  type Paths,
} from "./pseudonymize-demo-data";

// Every field set to an empty or null value. Each test overrides only what it needs.
function makePr(overrides: Partial<RawPr> = {}): RawPr {
  return {
    number: 1, title: "Test", url: "", isDraft: false, author: null,
    createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
    additions: 0, deletions: 0, reviewDecision: null,
    labels: null, reviewRequests: null, reviews: null,
    comments: { totalCount: 0, nodes: [] }, commits: { nodes: [] },
    ...overrides,
  };
}

// Fake logins only. Real ones never belong in the tests.
// alice is the author, bob reviewed, carol is a requested reviewer.
const people = {
  author: { login: "alice", url: "https://github.com/alice" },
  reviews: { nodes: [{ state: "APPROVED", submittedAt: null, author: { login: "bob" } }] },
  reviewRequests: { nodes: [{ requestedReviewer: { __typename: "User", login: "carol" } }] },
} satisfies Partial<RawPr>;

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

  it("gives logins named like Object properties a pseudonym", () => {
    const p = createPseudonymizer();
    expect(p.pseudonym("constructor")).toBe("user-001");
    expect(p.pseudonym("toString")).toBe("user-002");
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
    "Update @rails/ujs",
    "No handles here",
  ])("leaves %j unchanged", (title) => {
    expect(pseudonymizeTitle(title, p.pseudonym)).toBe(title);
  });
});

describe("pseudonymizePr", () => {
  const labels = { nodes: [{ name: "bug", color: "d73a4a" }] };

  it("replaces logins, blanks the author URL and points url at the PR list", () => {
    const p = createPseudonymizer();
    const result = pseudonymizePr(makePr({ ...people, title: "Ping @alice", labels }), p.pseudonym);

    expect(result.author).toEqual({ login: "user-001", url: "" });
    expect(result.title).toBe("Ping @user-001");
    expect(result.reviews?.nodes[0]).toEqual({
      state: "APPROVED",
      submittedAt: null,
      author: { login: "user-002" },
    });
    expect(result.reviewRequests?.nodes[0]?.requestedReviewer).toEqual({
      __typename: "User",
      login: "user-003",
    });
    expect(result.url).toBe(PULLS_URL);
    expect(result.labels).toEqual(labels);
  });

  it("keeps null authors, null reviewers and Team reviewers as they are", () => {
    const p = createPseudonymizer();
    const team = { __typename: "Team", name: "core", slug: "core" } as const;
    const result = pseudonymizePr(
      makePr({
        reviews: { nodes: [{ state: "COMMENTED", submittedAt: null, author: null }] },
        reviewRequests: {
          nodes: [null, { requestedReviewer: null }, { requestedReviewer: team }],
        },
      }),
      p.pseudonym,
    );

    expect(result.author).toBeNull();
    expect(result.reviews?.nodes[0].author).toBeNull();
    expect(result.reviewRequests?.nodes).toEqual([
      null,
      { requestedReviewer: null },
      { requestedReviewer: team },
    ]);
    expect(p.toJSON()).toEqual({});
  });

  it("throws on a requested reviewer type it does not know", () => {
    // Cast because the type only allows the five known __typename values.
    const unknown = { __typename: "Robot", login: "alice" } as unknown as RequestedReviewer;
    const pr = makePr({ reviewRequests: { nodes: [{ requestedReviewer: unknown }] } });
    expect(() => pseudonymizePr(pr, createPseudonymizer().pseudonym)).toThrow(
      "Unknown requestedReviewer",
    );
  });

  it("keeps null labels, reviews and review requests as null", () => {
    const result = pseudonymizePr(makePr(), createPseudonymizer().pseudonym);
    expect(result).toMatchObject({ labels: null, reviews: null, reviewRequests: null });
  });

  it("does not change the input PR", () => {
    const pr = makePr(people);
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
      makePr({ ...people, number: 59971, title: "Thanks @carol" }),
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
    await writeFile(paths.input, JSON.stringify([makePr(people)]));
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
    expect(prs[0].reviews?.nodes[0].author?.login).toBe("user-043");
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
  const text = await readFile(join(process.cwd(), "public/demo/pull-requests.json"), "utf8");
  const prs = JSON.parse(text) as RawPr[];
  const PSEUDONYM = /^user-\d{3,}$/;

  it("has PRs", () => {
    expect(prs.length).toBeGreaterThan(0);
  });

  it("only has pseudonyms as logins", () => {
    for (const pr of prs) {
      if (pr.author) expect(pr.author.login).toMatch(PSEUDONYM);
      for (const { author } of pr.reviews?.nodes ?? []) {
        if (author) expect(author.login).toMatch(PSEUDONYM);
      }
      for (const node of pr.reviewRequests?.nodes ?? []) {
        const reviewer = node?.requestedReviewer;
        if (reviewer && "login" in reviewer) expect(reviewer.login).toMatch(PSEUDONYM);
      }
    }
  });

  // Without __typename, the script can't tell Users from Teams and drops reviewers.
  it("tags every requested reviewer with __typename", () => {
    for (const pr of prs) {
      for (const node of pr.reviewRequests?.nodes ?? []) {
        if (node?.requestedReviewer) expect(node.requestedReviewer.__typename).toBeDefined();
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

  // Searches the whole file, so a link or email in any field is caught.
  it("has no GitHub links other than the PR list, and no emails", () => {
    for (const link of text.match(/https?:\/\/github\.com\/[^"\s]*/g) ?? []) {
      expect(link).toBe(PULLS_URL);
    }
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });

  it("numbers PRs 111, 112, ... with no gaps or duplicates", () => {
    const numbers = prs.map((pr) => pr.number).sort((a, b) => a - b);
    expect(numbers).toEqual(prs.map((_, i) => 111 + i));
  });
});
