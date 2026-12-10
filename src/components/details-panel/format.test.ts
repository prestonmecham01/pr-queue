import { describe, expect, it } from "vitest";

import type { PullRequest } from "@/data/pull-request";

import {
  EMPTY_TEXT,
  formatDateTime,
  formatDecision,
  formatRequestedReviewer,
  formatReviewState,
  getShownReviews,
} from "./format";

type Review = PullRequest["latestReviews"][number];

function review(submittedAt: string | null, author = "user-a"): Review {
  return { state: "COMMENTED", submittedAt, author };
}

describe("formatDateTime", () => {
  it("shows the absolute date and time in the given time zone", () => {
    expect(formatDateTime("2026-11-03T09:05:00Z", "UTC")).toBe("Nov 3, 2026, 9:05 AM");
  });

  it("uses the time zone to decide the day", () => {
    expect(formatDateTime("2026-11-03T23:30:00Z", "Asia/Tokyo")).toBe("Nov 4, 2026, 8:30 AM");
  });
});

describe("formatDecision", () => {
  it("says there is no decision for null", () => {
    expect(formatDecision(null)).toBe(EMPTY_TEXT.decision);
  });

  it("uses the same words as the grid for a decision", () => {
    expect(formatDecision("CHANGES_REQUESTED")).toBe("Changes Requested");
  });
});

describe("formatRequestedReviewer", () => {
  it.each([
    [{ kind: "User", name: "user-a" }, "user-a"],
    [{ kind: "Team", name: "core" }, "core (team)"],
    [{ kind: "EnterpriseTeam", name: "platform" }, "platform (team)"],
    [{ kind: "Unknown", name: "something" }, "something"],
  ] as const)("formats %j", (reviewer, expected) => {
    expect(formatRequestedReviewer(reviewer)).toBe(expected);
  });
});

describe("formatReviewState", () => {
  it("turns the GitHub state into words", () => {
    expect(formatReviewState("CHANGES_REQUESTED")).toBe("Changes requested");
  });
});

describe("getShownReviews", () => {
  it("orders newest first and puts undated reviews last", () => {
    const shown = getShownReviews([
      review("2026-11-01T00:00:00Z", "old"),
      review(null, "pending"),
      review("2026-11-03T00:00:00Z", "new"),
    ]);

    expect(shown.map(({ author }) => author)).toEqual(["new", "old", "pending"]);
  });

  it("shows at most 5 and does not change the input", () => {
    const input = Array.from({ length: 7 }, (_, i) => review(`2026-11-0${i + 1}T00:00:00Z`));
    const copy = [...input];

    expect(getShownReviews(input)).toHaveLength(5);
    expect(input).toEqual(copy);
  });
});
