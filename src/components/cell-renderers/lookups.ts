import type { CiState, PullRequest } from "@/data/pull-request";

export type ReviewDecision = NonNullable<PullRequest["reviewDecision"]>;

export type CiIcon = "check" | "x" | "dot" | "circle";

export type CiDisplay = {
  label: string;
  color: string | undefined;
  icon: CiIcon | null;
};

export const REVIEW_DECISION_LABELS: Record<ReviewDecision, string> = {
  APPROVED: "Approved",
  CHANGES_REQUESTED: "Changes Requested",
  REVIEW_REQUIRED: "Review Required",
};

export const CI_STATES: Record<CiState, CiDisplay> = {
  SUCCESS: { label: "Success", color: "#1f883d", icon: "check" },
  FAILURE: { label: "Failure", color: "#cf222e", icon: "x" },
  ERROR: { label: "Error", color: "#cf222e", icon: "x" },
  PENDING: { label: "Pending", color: "#9a6700", icon: "dot" },
  EXPECTED: { label: "Expected", color: "#9a6700", icon: "circle" },
  NONE: { label: "No CI", color: undefined, icon: null },
};

export const EMPTY = "—";

export const ADDITIONS_COLOR = "#1a7f37";
export const DELETIONS_COLOR = "#d1242f";
