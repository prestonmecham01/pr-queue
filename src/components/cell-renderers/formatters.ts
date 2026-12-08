import type { Flag } from "@/data/get-flags";
import type { CiState, PullRequest } from "@/data/pull-request";

import { CI_STATES, EMPTY, FLAG_DISPLAYS, REVIEW_DECISION_LABELS } from "./lookups";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const UNITS: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: "year", seconds: YEAR },
  { unit: "month", seconds: MONTH },
  { unit: "week", seconds: WEEK },
  { unit: "day", seconds: DAY },
  { unit: "hour", seconds: HOUR },
  { unit: "minute", seconds: MINUTE },
];

const relativeTimeFormat = new Intl.RelativeTimeFormat("en", { numeric: "always" });

export function formatRelativeTime(iso: string | null, now: Date): string {
  if (iso === null) return EMPTY;

  const elapsedSeconds = (now.getTime() - new Date(iso).getTime()) / 1000;
  const match = UNITS.find(({ seconds }) => elapsedSeconds >= seconds);

  if (!match) return "just now";
  
  // Round down, so only completed units are counted. Negative means "ago".
  return relativeTimeFormat.format(-Math.floor(elapsedSeconds / match.seconds), match.unit);
}

export function formatReviewDecision(reviewDecision: PullRequest["reviewDecision"]): string {
  return reviewDecision === null ? EMPTY : REVIEW_DECISION_LABELS[reviewDecision];
}

export function formatCiState(ciState: CiState): string {
  return CI_STATES[ciState].label;
}

export function formatDraft(isDraft: boolean): string {
  return isDraft ? "Draft" : EMPTY;
}

export function formatFlags(flags: Flag[]): string {
  if (flags.length === 0) return EMPTY;

  return flags.map(({ type }) => FLAG_DISPLAYS[type].label).join(", ");
}
