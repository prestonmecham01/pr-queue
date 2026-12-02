import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

import { fixturePullRequests } from "@/mocks/fixture";
import type { RawPr, RequestedReviewer as RawRequestedReviewer } from "./github-types";
import { normalizePullRequest } from "./normalize-pull-request";

function fixturePr(number: number): RawPr {
  const pr = fixturePullRequests.find((candidate) => candidate.number === number);
  if (!pr) throw new Error(`No fixture PR #${number}`);
  return pr;
}

describe("normalizePullRequest", () => {
  it("flattens a typical pull request", () => {
    expect(normalizePullRequest(fixturePr(105))).toEqual({
      additions: 120,
      author: "user-a",
      ciState: "SUCCESS",
      commentCount: 1,
      createdAt: "2026-11-20T09:00:00Z",
      deletions: 14,
      isDraft: false,
      labels: [{ color: "a2eeef", name: "enhancement" }],
      lastCommitDate: "2026-11-27T15:00:00Z",
      latestReviews: [],
      number: 105,
      recentCommentDates: ["2026-11-21T10:00:00Z"],
      requestedReviewers: [{ kind: "User", name: "user-b" }],
      reviewDecision: "REVIEW_REQUIRED",
      title: "Add retry to the sync job",
      updatedAt: "2026-11-27T15:30:00Z",
      url: "https://github.com/example/repo/pull/105",
    });
  });

  it('uses "NONE" when there is no status rollup', () => {
    expect(normalizePullRequest(fixturePr(103)).ciState).toBe("NONE");
  });

  it("keeps a deleted author as null and maps a team reviewer", () => {
    const pr = normalizePullRequest(fixturePr(102));

    expect(pr.author).toBeNull();
    expect(pr.requestedReviewers).toEqual([{ kind: "Team", name: "core-team" }]);
  });

  it("maps bots and mannequins to User, enterprise teams to EnterpriseTeam, and a missing reviewer to Unknown", () => {
    const raw: RawPr = {
      ...fixturePr(105),
      reviewRequests: {
        nodes: [
          { requestedReviewer: { __typename: "Bot", login: "ci-bot" } },
          { requestedReviewer: { __typename: "Mannequin", login: "imported-user" } },
          { requestedReviewer: { __typename: "EnterpriseTeam", name: "platform", slug: "platform" } },
          { requestedReviewer: null },
        ],
      },
    };

    expect(normalizePullRequest(raw).requestedReviewers).toEqual([
      { kind: "User", name: "ci-bot" },
      { kind: "User", name: "imported-user" },
      { kind: "EnterpriseTeam", name: "platform" },
      { kind: "Unknown", name: "Unknown reviewer" },
    ]);
  });

  it("maps a reviewer type it doesn't know to Unknown", () => {
    const futureReviewer = { __typename: "FutureReviewer", login: "x" } as unknown as RawRequestedReviewer;
    const raw: RawPr = {
      ...fixturePr(105),
      reviewRequests: { nodes: [{ requestedReviewer: futureReviewer }] },
    };

    expect(normalizePullRequest(raw).requestedReviewers).toEqual([
      { kind: "Unknown", name: "Unknown reviewer" },
    ]);
  });

  it("flattens reviews, keeping a null author and null submittedAt", () => {
    const raw: RawPr = {
      ...fixturePr(105),
      reviews: {
        nodes: [
          { author: { login: "user-b" }, state: "APPROVED", submittedAt: "2026-11-26T12:00:00Z" },
          { author: null, state: "PENDING", submittedAt: null },
        ],
      },
    };

    expect(normalizePullRequest(raw).latestReviews).toEqual([
      { author: "user-b", state: "APPROVED", submittedAt: "2026-11-26T12:00:00Z" },
      { author: null, state: "PENDING", submittedAt: null },
    ]);
  });

  it("drops null nodes and handles missing lists", () => {
    const raw: RawPr = {
      ...fixturePr(105),
      labels: { nodes: [null, { color: "d73a4a", name: "bug" }] },
      reviewRequests: null,
      reviews: null,
      comments: { totalCount: 2, nodes: [null, { createdAt: "2026-11-22T08:00:00Z" }] },
      commits: { nodes: [] },
    };

    const pr = normalizePullRequest(raw);

    expect(pr.labels).toEqual([{ color: "d73a4a", name: "bug" }]);
    expect(pr.requestedReviewers).toEqual([]);
    expect(pr.latestReviews).toEqual([]);
    expect(pr.commentCount).toBe(2);
    expect(pr.recentCommentDates).toEqual(["2026-11-22T08:00:00Z"]);
    expect(pr.lastCommitDate).toBeNull();
    expect(pr.ciState).toBe("NONE");
  });

  it("normalizes every PR in the demo snapshot", async () => {
    const prs = JSON.parse(await readFile("public/demo/pull-requests.json", "utf8")) as RawPr[];

    const normalized = prs.map(normalizePullRequest);

    expect(normalized).toHaveLength(prs.length);
  });
});
