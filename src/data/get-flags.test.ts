import { describe, expect, it } from "vitest";

import { FLAG_CONFIG, getFlags, type Flag } from "./get-flags";
import type { PullRequest } from "./pull-request";

const now = new Date("2026-12-01T12:00:00Z");
const viewer = "user-a";

const reviewRequested: Flag = { type: "reviewRequested", reason: "Review requested of you" };
const changesRequested: Flag = { type: "changesRequested", reason: "Changes requested on your PR" };
const ciFailing: Flag = { type: "ciFailing", reason: "CI failing" };

function daysAgo(days: number): string {
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

// With no overrides, this PR gets no flags.
function makePr(overrides: Partial<PullRequest> = {}): PullRequest {
  return {
    number: 1,
    title: "Example",
    url: "https://github.com/example/repo/pull/1",
    isDraft: false,
    author: "user-b",
    createdAt: daysAgo(30),
    updatedAt: daysAgo(0),
    additions: 1,
    deletions: 0,
    reviewDecision: null,
    labels: [],
    requestedReviewers: [],
    latestReviews: [],
    commentCount: 0,
    recentCommentDates: [],
    lastCommitDate: null,
    ciState: "SUCCESS",
    ...overrides,
  };
}

function flagsFor(overrides: Partial<PullRequest>, config = FLAG_CONFIG): Flag[] {
  return getFlags(makePr(overrides), now, config, viewer);
}

describe("getFlags", () => {
  it("returns [] when nothing applies", () => {
    expect(flagsFor({})).toEqual([]);
  });

  describe("reviewRequested", () => {
    it("flags when the viewer is a requested reviewer", () => {
      const requestedReviewers: PullRequest["requestedReviewers"] = [
        { kind: "User", name: "user-c" },
        { kind: "User", name: viewer },
      ];

      expect(flagsFor({ requestedReviewers })).toEqual([reviewRequested]);
    });

    it("does not flag when only someone else is requested", () => {
      expect(flagsFor({ requestedReviewers: [{ kind: "User", name: "user-c" }] })).toEqual([]);
    });

    it("ignores case", () => {
      expect(flagsFor({ requestedReviewers: [{ kind: "User", name: "User-A" }] })).toEqual([
        reviewRequested,
      ]);
    });

    it("skips a team, even one with the same name as the viewer", () => {
      expect(flagsFor({ requestedReviewers: [{ kind: "Team", name: viewer }] })).toEqual([]);
    });
  });

  describe("changesRequested", () => {
    it("flags the viewer's own PR, ignoring case", () => {
      const flags = flagsFor({ author: "User-A", reviewDecision: "CHANGES_REQUESTED" });

      expect(flags).toEqual([changesRequested]);
    });

    it("does not flag someone else's PR", () => {
      expect(flagsFor({ reviewDecision: "CHANGES_REQUESTED" })).toEqual([]);
    });

    it("does not flag a PR with a null author", () => {
      expect(flagsFor({ author: null, reviewDecision: "CHANGES_REQUESTED" })).toEqual([]);
    });

    it.each(["APPROVED", "REVIEW_REQUIRED", null] as const)(
      "does not flag the viewer's own PR when the decision is %s",
      (reviewDecision) => {
        expect(flagsFor({ author: viewer, reviewDecision })).toEqual([]);
      },
    );
  });

  describe("ciFailing", () => {
    it.each(["FAILURE", "ERROR"] as const)("flags %s", (ciState) => {
      expect(flagsFor({ ciState })).toEqual([ciFailing]);
    });

    it.each(["PENDING", "EXPECTED", "NONE", "SUCCESS"] as const)("does not flag %s", (ciState) => {
      expect(flagsFor({ ciState })).toEqual([]);
    });
  });

  describe("inactive", () => {
    it("flags at exactly the threshold", () => {
      expect(flagsFor({ updatedAt: daysAgo(7) })).toEqual([
        { type: "inactive", reason: "No activity for 7 days" },
      ]);
    });

    it("does not flag one day under the threshold", () => {
      expect(flagsFor({ updatedAt: daysAgo(6) })).toEqual([]);
    });

    it("counts whole days only", () => {
      expect(flagsFor({ updatedAt: daysAgo(6.99) })).toEqual([]);
    });

    it("does not flag activity in the future", () => {
      expect(flagsFor({ updatedAt: daysAgo(-10) })).toEqual([]);
    });

    it("uses the threshold from a custom config", () => {
      expect(flagsFor({ updatedAt: daysAgo(3) }, { inactiveDays: 3 })).toEqual([
        { type: "inactive", reason: "No activity for 3 days" },
      ]);
      expect(flagsFor({ updatedAt: daysAgo(7) }, { inactiveDays: 8 })).toEqual([]);
    });

    it('says "1 day" for exactly one day', () => {
      expect(flagsFor({ updatedAt: daysAgo(1) }, { inactiveDays: 1 })).toEqual([
        { type: "inactive", reason: "No activity for 1 day" },
      ]);
    });
  });

  it("returns multiple flags in the fixed order", () => {
    const flags = flagsFor({
      author: viewer,
      ciState: "FAILURE",
      requestedReviewers: [{ kind: "User", name: viewer }],
      reviewDecision: "CHANGES_REQUESTED",
      updatedAt: daysAgo(9),
    });

    expect(flags).toEqual([
      reviewRequested,
      changesRequested,
      ciFailing,
      { type: "inactive", reason: "No activity for 9 days" },
    ]);
  });

  it("does not mutate the input PR", () => {
    const reviewer = Object.freeze({ kind: "User" as const, name: "User-A" });
    const requestedReviewers = [reviewer];
    Object.freeze(requestedReviewers);
    const pr = Object.freeze(makePr({ requestedReviewers }));
    const before = structuredClone(pr);

    getFlags(pr, now, FLAG_CONFIG, viewer);

    expect(pr).toEqual(before);
  });
});

describe("getFlags for the demo viewers", () => {
  const prs = [
    makePr({ number: 1, author: "user-030", reviewDecision: "CHANGES_REQUESTED" }),
    makePr({ number: 2, author: "user-025", reviewDecision: "CHANGES_REQUESTED" }),
    makePr({ number: 3, requestedReviewers: [{ kind: "User", name: "user-002" }] }),
  ];

  const flagTypesFor = (login: string) =>
    prs.map((pr) => getFlags(pr, now, FLAG_CONFIG, login).map(({ type }) => type));

  it("flags a review request only for user-002", () => {
    expect(flagTypesFor("user-002")).toEqual([[], [], ["reviewRequested"]]);
  });

  it("flags changes requested on user-030's own PR only for user-030", () => {
    expect(flagTypesFor("user-030")).toEqual([["changesRequested"], [], []]);
  });

  it("flags changes requested on user-025's own PR only for user-025", () => {
    expect(flagTypesFor("user-025")).toEqual([[], ["changesRequested"], []]);
  });
});
