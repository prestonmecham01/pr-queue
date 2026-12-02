// @vitest-environment node
// MSW's Node server runs in Node, not jsdom (as in MSW's Vitest quick start).
import { readFile } from "node:fs/promises";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import type { RawPr } from "@/data/github-types";
import { DEMO_VIEWER_LOGIN } from "./handlers";
import { server } from "./node";

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// Shortened copy of the query in scripts/fetch-demo-data.mjs. Importing that
// script would run it. The handler ignores the field list and only reads the
// variables, so a short query is enough here.
const query = `
  query($owner: String!, $name: String!, $first: Int!, $after: String) {
    viewer { login }
    repository(owner: $owner, name: $name) {
      pullRequests(first: $first, after: $after, states: OPEN) {
        totalCount
        nodes { number }
        pageInfo { hasNextPage endCursor }
      }
    }
    rateLimit { cost remaining }
  }
`;

type PageResponse = {
  data: {
    viewer: { login: string };
    repository: {
      pullRequests: {
        totalCount: number;
        nodes: { number: number }[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    };
    rateLimit: { cost: number; remaining: number };
  };
};

async function fetchPage(first: number, after: string | null) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      variables: { owner: "example", name: "repo", first, after },
    }),
  });
  return (await res.json()) as PageResponse;
}

describe("GitHub GraphQL mock handler", () => {
  it("pages through the fixture using first and endCursor", async () => {
    const page1 = await fetchPage(2, null);
    const prs1 = page1.data.repository.pullRequests;
    expect(prs1.totalCount).toBe(5);
    expect(prs1.nodes.map((pr) => pr.number)).toEqual([105, 104]);
    expect(prs1.pageInfo.hasNextPage).toBe(true);
    expect(page1.data.rateLimit.remaining).toBeGreaterThan(0);
    expect(page1.data.viewer.login).toBe(DEMO_VIEWER_LOGIN);

    const page2 = await fetchPage(2, prs1.pageInfo.endCursor);
    const prs2 = page2.data.repository.pullRequests;
    expect(prs2.totalCount).toBe(5);
    expect(prs2.nodes.map((pr) => pr.number)).toEqual([103, 102]);
    expect(prs2.pageInfo.hasNextPage).toBe(true);
  });

  it("returns an empty last page when after is past the end", async () => {
    const page = await fetchPage(2, "10");
    const prs = page.data.repository.pullRequests;
    expect(prs.totalCount).toBe(5);
    expect(prs.nodes).toEqual([]);
    expect(prs.pageInfo).toMatchObject({ hasNextPage: false, endCursor: null });
  });
});

describe("DEMO_VIEWER_LOGIN", () => {
  it("is the most review-requested user in the demo snapshot", async () => {
    const prs = JSON.parse(await readFile("public/demo/pull-requests.json", "utf8")) as RawPr[];

    // Count review requests per user login. Teams have no login, so skip them.
    const counts = new Map<string, number>();
    for (const pr of prs) {
      for (const request of pr.reviewRequests?.nodes ?? []) {
        const reviewer = request?.requestedReviewer;
        if (reviewer?.__typename === "User") {
          counts.set(reviewer.login, (counts.get(reviewer.login) ?? 0) + 1);
        }
      }
    }

    const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
    expect(first[0]).toBe(DEMO_VIEWER_LOGIN);
    // A tie would make "most review-requested" arbitrary.
    expect(first[1]).toBeGreaterThan(second[1]);
  });
});
