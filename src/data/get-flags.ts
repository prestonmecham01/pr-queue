import type { PullRequest } from "./pull-request";

export const FLAG_CONFIG = { inactiveDays: 7 };
export type FlagType = "reviewRequested" | "changesRequested" | "ciFailing" | "inactive";
export type Flag = { type: FlagType; reason: string };

// Ranking rule for the Flags column, used by rank-pull-requests.ts:
// 1. A PR whose higher priority flag comes earlier in this list ranks first.
// 2. If the higher priority flags tie, the PR with more flags ranks first.
// 3. If that ties too, the PR with the older updatedAt ranks first.
// PRs with no flags rank after all flagged PRs and follow rules 2 and 3.
export const FLAG_PRIORITY: FlagType[] = [
  "reviewRequested",
  "changesRequested",
  "ciFailing",
  "inactive",
];

const MS_PER_DAY = 86_400_000;

// Flags are returned in a fixed order: the order of the checks below.
export function getFlags(
  pr: PullRequest,
  now: Date,
  config: typeof FLAG_CONFIG,
  viewerLogin: string,
): Flag[] {
  const flags: Flag[] = [];
  const viewer = viewerLogin.toLowerCase();

  const isReviewRequested = pr.requestedReviewers.some(
    ({ kind, name }) => kind === "User" && name.toLowerCase() === viewer,
  );

  if (isReviewRequested) {
    flags.push({ type: "reviewRequested", reason: "Review requested of you" });
  }

  const isOwnPr = pr.author?.toLowerCase() === viewer;
  if (isOwnPr && pr.reviewDecision === "CHANGES_REQUESTED") {
    flags.push({ type: "changesRequested", reason: "Changes requested on your PR" });
  }

  if (pr.ciState === "FAILURE" || pr.ciState === "ERROR") {
    flags.push({ type: "ciFailing", reason: "CI failing" });
  }

  const days = Math.floor((now.getTime() - Date.parse(pr.updatedAt)) / MS_PER_DAY);
  if (days >= config.inactiveDays) {
    const unit = days === 1 ? "day" : "days";
    flags.push({ type: "inactive", reason: `No activity for ${days} ${unit}` });
  }

  return flags;
}
