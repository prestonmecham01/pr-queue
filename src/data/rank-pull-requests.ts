import { FLAG_PRIORITY, type Flag } from "./get-flags";

export type Rankable = { flags: Flag[]; updatedAt: string };

export function hasFlags(flags: Flag[] | undefined): boolean {
  return flags !== undefined && flags.length > 0;
}

// Position of the best flag in FLAG_PRIORITY. Lower is more urgent.
// No flags gives Infinity, so unflagged PRs come after every flagged one.
function bestPriority(flags: Flag[]): number {
  return Math.min(...flags.map(({ type }) => FLAG_PRIORITY.indexOf(type)), Infinity);
}

// Negative: a comes first. Positive: b comes first. Zero: a full tie.
export function compareByRank(a: Rankable, b: Rankable): number {
  const byPriority = bestPriority(a.flags) - bestPriority(b.flags);
  // Infinity - Infinity is NaN, so check for a tie before using the result.
  if (byPriority !== 0 && !Number.isNaN(byPriority)) return byPriority;

  const byFlagCount = b.flags.length - a.flags.length;
  if (byFlagCount !== 0) return byFlagCount;

  return Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
}

export function rankPullRequests<T extends Rankable>(items: readonly T[]): T[] {
  return items.toSorted(compareByRank);
}
