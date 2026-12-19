import { FLAG_CONFIG, type FlagType } from "@/data/get-flags";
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
  SUCCESS: { label: "Success", color: "#1a7f37", icon: "check" },
  FAILURE: { label: "Failure", color: "#cf222e", icon: "x" },
  ERROR: { label: "Error", color: "#cf222e", icon: "x" },
  PENDING: { label: "Pending", color: "#9a6700", icon: "dot" },
  EXPECTED: { label: "Expected", color: "#9a6700", icon: "circle" },
  NONE: { label: "No CI", color: undefined, icon: null },
};

export function getFlagDisplays(
  config: typeof FLAG_CONFIG,
): Record<FlagType, { label: string; color: string }> {
  return {
    readyToMerge: { label: "Ready to Merge", color: "#1A7F37" },
    ciFailing: { label: "CI Failing", color: "#CF222E" },
    changesRequested: { label: "Changes Requested", color: "#0969DA" },
    reviewRequested: { label: "Review Requested", color: "#8250DF" },
    inactive: { label: `Inactive ${config.inactiveDays}d+`, color: "#9A6700" },
  };
}

export const FLAG_DISPLAYS = getFlagDisplays(FLAG_CONFIG);

export const EMPTY = "—";

export const ADDITIONS_COLOR = "#1a7f37";
export const DELETIONS_COLOR = "#d1242f";
