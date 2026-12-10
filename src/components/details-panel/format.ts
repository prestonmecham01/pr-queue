import type { PullRequest, RequestedReviewer, ReviewState } from "@/data/pull-request";

import { REVIEW_DECISION_LABELS } from "../cell-renderers/lookups";

export const EMPTY_TEXT = {
  flags: "No flags",
  decision: "No decision",
  requestedReviewers: "No requested reviewers",
  reviews: "No reviews",
  labels: "No labels",
};

export const REVIEWS_SHOWN = 5;

type Review = PullRequest["latestReviews"][number];

const REVIEW_STATE_LABELS: Record<ReviewState, string> = {
  APPROVED: "Approved",
  CHANGES_REQUESTED: "Changes requested",
  COMMENTED: "Commented",
  DISMISSED: "Dismissed",
  PENDING: "Pending",
};

export function formatDateTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(iso));
}

export function formatReviewState(state: ReviewState): string {
  return REVIEW_STATE_LABELS[state];
}

export function formatRequestedReviewer({ kind, name }: RequestedReviewer): string {
  return kind === "User" || kind === "Unknown" ? name : `${name} (team)`;
}

export function formatDecision(reviewDecision: PullRequest["reviewDecision"]): string {
  if (reviewDecision === null) return EMPTY_TEXT.decision;
  return REVIEW_DECISION_LABELS[reviewDecision];
}

// Newest first. A review with no date (still pending) goes last.
export function getShownReviews(reviews: Review[]): Review[] {
  return [...reviews]
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""))
    .slice(0, REVIEWS_SHOWN);
}
