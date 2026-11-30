// One-time script: turns the raw rails/rails capture into anonymized demo data.
// Run with: node scripts/pseudonymize-demo-data.ts
//
// The real-to-pseudonym map is saved to scripts/pseudonym-map.json, which is
// gitignored and must never be committed.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { RawPr, ReviewAuthor, RequestedReviewer } from "../src/data/github-types";

export type PseudonymMap = Record<string, string>;

export const PULLS_URL = "https://github.com/rails/rails/pulls";
export const FIRST_PR_NUMBER = 111;

const PREFIX = "user-";

// Gives each real login one pseudonym (user-001, user-002, ...) and reuses it.
export function createPseudonymizer(existing: PseudonymMap = {}) {
  const map: PseudonymMap = { ...existing };
  // Continue numbering after the highest number already in the map.
  let count = Object.values(map).reduce((max, name) => {
    const n = Number(name.slice(PREFIX.length));
    return Number.isInteger(n) && n > max ? n : max;
  }, 0);

  return {
    pseudonym(login: string): string {
      // hasOwn, not map[login]: a login like "constructor" would find
      // Object.prototype.constructor and skip getting a pseudonym.
      if (!Object.hasOwn(map, login)) {
        count += 1;
        map[login] = `${PREFIX}${String(count).padStart(3, "0")}`;
      }
      return map[login];
    },
    toJSON(): PseudonymMap {
      return { ...map };
    },
  };
}

// Matches @handle when the @ is not preceded by a letter, digit or underscore
// (so "email@host" is skipped) and the handle follows GitHub login rules:
// starts with a letter or digit, then letters, digits or hyphens, 39 chars max.
// Ruby operators like `-@` and `+@` are skipped because no letter follows the @.
const HANDLE = /(?<![A-Za-z0-9_])@([A-Za-z0-9][A-Za-z0-9-]{0,38})(?![A-Za-z0-9/-])/g;

export function pseudonymizeTitle(title: string, pseudonym: (login: string) => string): string {
  return title.replace(HANDLE, (_match, login: string) => `@${pseudonym(login)}`);
}

function pseudonymizeReviewAuthor(actor: ReviewAuthor, pseudonym: (login: string) => string): ReviewAuthor {
  // null (deleted user) and Teams (have `name`, not `login`) are kept as-is.
  if (!actor?.login) return actor;
  return { ...actor, login: pseudonym(actor.login) };
}

function pseudonymizeReviewer(
  reviewer: RequestedReviewer,
  pseudonym: (login: string) => string,
): RequestedReviewer {
  if (reviewer === null) return null;
  switch (reviewer.__typename) {
    case "User":
    case "Bot":
    case "Mannequin":
      return { ...reviewer, login: pseudonym(reviewer.login) };
    case "Team":
    case "EnterpriseTeam":
      return reviewer;
    default:
      // A new type from GitHub would otherwise drop the reviewer silently,
      // or keep a real login. Stop so a person can check it.
      throw new Error(`Unknown requestedReviewer: ${JSON.stringify(reviewer)}`);
  }
}

// Returns a new PR object; the input is not changed.
export function pseudonymizePr(pr: RawPr, pseudonym: (login: string) => string): RawPr {
  return {
    ...pr,
    title: pseudonymizeTitle(pr.title, pseudonym),
    url: PULLS_URL,
    author: pr.author ? { ...pr.author, login: pseudonym(pr.author.login), url: "" } : null,
    reviews: pr.reviews === null ? null : {
      ...pr.reviews,
      nodes: pr.reviews.nodes.map((node) => ({
        ...node,
        author: pseudonymizeReviewAuthor(node.author, pseudonym),
      })),
    },
    reviewRequests: pr.reviewRequests === null ? null : {
      ...pr.reviewRequests,
      nodes: pr.reviewRequests.nodes.map((node) =>
        node === null ? node : ({
        ...node,
        requestedReviewer: pseudonymizeReviewer(node.requestedReviewer, pseudonym),
      })),
    },
  };
}

// Replaces real PR numbers with 111, 112, ... The oldest PR (by createdAt)
// gets the lowest number, like on GitHub. The array order stays the same.
export function renumberPrs(prs: RawPr[]): RawPr[] {
  const oldestFirst = [...prs].sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.number - b.number,
  );
  const newNumber = new Map(oldestFirst.map((pr, i) => [pr, FIRST_PR_NUMBER + i]));
  return prs.map((pr) => ({ ...pr, number: newNumber.get(pr) as number }));
}

export function pseudonymizePrs(prs: RawPr[], existing: PseudonymMap = {}) {
  const pseudonymizer = createPseudonymizer(existing);
  const pseudonymized = prs.map((pr) => pseudonymizePr(pr, pseudonymizer.pseudonym));
  return { prs: renumberPrs(pseudonymized), map: pseudonymizer.toJSON() };
}

export type Paths = {
  input: string;
  metadataIn: string;
  map: string;
  output: string;
  metadataOut: string;
};

export const DEFAULT_PATHS: Paths = {
  input: "scripts/capture-output/graphql_response.txt",
  metadataIn: "data/raw/metadata.json",
  map: "scripts/pseudonym-map.json",
  output: "public/demo/pull-requests.json",
  metadataOut: "public/demo/metadata.json",
};

async function readMap(path: string): Promise<PseudonymMap> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as PseudonymMap;
  } catch (error) {
    // No map yet is normal on the first run. Any other error is a real problem.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

// `minify` drops all spaces and newlines to make the file smaller to download.
async function writeJson(path: string, data: unknown, minify = false): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(data, null, minify ? 0 : 2)}\n`);
}

export async function main(paths: Paths): Promise<void> {
  const raw = JSON.parse(await readFile(paths.input, "utf8")) as RawPr[];
  const metadata: unknown = JSON.parse(await readFile(paths.metadataIn, "utf8"));
  const { prs, map } = pseudonymizePrs(raw, await readMap(paths.map));

  await writeJson(paths.output, prs, true);
  await writeJson(paths.metadataOut, metadata);
  await writeJson(paths.map, map);
  console.log(`Wrote ${prs.length} PRs with ${Object.keys(map).length} pseudonyms.`);
}

/* v8 ignore next 3 -- only runs from the command line, not in tests */
if (import.meta.main) {
  await main(DEFAULT_PATHS);
}
