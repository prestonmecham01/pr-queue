import { describe, expect, it } from "vitest";

import { formatCiState, formatDraft, formatRelativeTime, formatReviewDecision } from "./formatters";
import { CI_STATES, REVIEW_DECISION_LABELS } from "./lookups";

const NOW = new Date("2026-12-01T12:00:00Z");

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function secondsAgo(seconds: number): string {
  return new Date(NOW.getTime() - seconds * 1000).toISOString();
}

describe("formatRelativeTime", () => {
  it.each([
    [0, "just now"],
    [MINUTE - 1, "just now"],
    [MINUTE, "1 minute ago"],
    [2 * MINUTE, "2 minutes ago"],
    [HOUR - 1, "59 minutes ago"],
    [HOUR, "1 hour ago"],
    [DAY - 1, "23 hours ago"],
    [DAY, "1 day ago"],
    [7 * DAY - 1, "6 days ago"],
    [7 * DAY, "1 week ago"],
    [30 * DAY - 1, "4 weeks ago"],
    [30 * DAY, "1 month ago"],
    [365 * DAY - 1, "12 months ago"],
    [365 * DAY, "1 year ago"],
    [730 * DAY, "2 years ago"],
  ])("formats %i seconds ago as %s", (seconds, expected) => {
    expect(formatRelativeTime(secondsAgo(seconds), NOW)).toBe(expected);
  });

  it("returns an em dash for null", () => {
    expect(formatRelativeTime(null, NOW)).toBe("—");
  });

  it("treats a future date as just now", () => {
    expect(formatRelativeTime(secondsAgo(-DAY), NOW)).toBe("just now");
  });
});

describe("formatReviewDecision", () => {
  it.each([
    ["APPROVED", "Approved"],
    ["CHANGES_REQUESTED", "Changes Requested"],
    ["REVIEW_REQUIRED", "Review Required"],
    [null, "—"],
  ] as const)("formats %s as %s", (reviewDecision, expected) => {
    expect(formatReviewDecision(reviewDecision)).toBe(expected);
  });
});

describe("formatCiState", () => {
  it.each([
    ["SUCCESS", "Success"],
    ["FAILURE", "Failure"],
    ["ERROR", "Error"],
    ["PENDING", "Pending"],
    ["EXPECTED", "Expected"],
    ["NONE", "No CI"],
  ] as const)("formats %s as %s", (ciState, expected) => {
    expect(formatCiState(ciState)).toBe(expected);
  });
});

describe("formatDraft", () => {
  it("returns Draft for a draft", () => {
    expect(formatDraft(true)).toBe("Draft");
  });

  it("returns an em dash otherwise", () => {
    expect(formatDraft(false)).toBe("—");
  });
});

describe("lookup tables", () => {
  it("has every review decision", () => {
    expect(Object.keys(REVIEW_DECISION_LABELS).sort()).toEqual(["APPROVED", "CHANGES_REQUESTED", "REVIEW_REQUIRED"]);
  });

  it("has every CI state", () => {
    expect(Object.keys(CI_STATES).sort()).toEqual(["ERROR", "EXPECTED", "FAILURE", "NONE", "PENDING", "SUCCESS"]);
  });
});
