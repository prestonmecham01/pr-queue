import { describe, expect, it } from "vitest";

import { FLAG_PRIORITY, type Flag, type FlagType } from "./get-flags";
import { compareByRank, hasFlags, rankPullRequests, type Rankable } from "./rank-pull-requests";

function flag(type: FlagType): Flag {
  return { type, reason: type };
}

type Item = Rankable & { id: string };

function item(id: string, types: FlagType[], updatedAt = "2026-11-10T00:00:00Z"): Item {
  return { id, flags: types.map(flag), updatedAt };
}

function ids(items: Item[]): string[] {
  return items.map(({ id }) => id);
}

describe("rankPullRequests", () => {
  it("orders by the highest-priority flag, following FLAG_PRIORITY", () => {
    const items = FLAG_PRIORITY.map((type) => item(type, [type])).reverse();

    expect(ids(rankPullRequests(items))).toEqual([...FLAG_PRIORITY]);
  });

  it("ranks by the best flag, not by the number of flags", () => {
    const items = [
      item("many-low", ["ciFailing", "inactive"]),
      item("one-high", ["reviewRequested"]),
    ];

    expect(ids(rankPullRequests(items))).toEqual(["one-high", "many-low"]);
  });

  it("ranks ready-to-merge ahead of a PR that only has a review request", () => {
    const items = [
      item("review", ["reviewRequested"], "2026-11-01T00:00:00Z"),
      item("ready", ["readyToMerge"]),
    ];

    expect(ids(rankPullRequests(items))).toEqual(["ready", "review"]);
  });

  it("orders ready-to-merge PRs by flag count, ahead of other combinations", () => {
    const items = [
      item("others", ["reviewRequested", "changesRequested", "ciFailing", "inactive"]),
      item("ready", ["readyToMerge"]),
      item("ready-inactive", ["readyToMerge", "inactive"]),
    ];

    expect(ids(rankPullRequests(items))).toEqual(["ready-inactive", "ready", "others"]);
  });

  it("puts the PR with more flags first when the best flag ties", () => {
    const items = [
      item("one", ["ciFailing"]),
      item("two", ["ciFailing", "inactive"]),
    ];

    expect(ids(rankPullRequests(items))).toEqual(["two", "one"]);
  });

  it("puts the older updatedAt first when priority and flag count tie", () => {
    const items = [
      item("newer", ["inactive"], "2026-11-05T00:00:00Z"),
      item("older", ["inactive"], "2026-11-01T00:00:00Z"),
    ];

    expect(ids(rankPullRequests(items))).toEqual(["older", "newer"]);
  });

  it("puts unflagged PRs after flagged ones, oldest first", () => {
    const items = [
      item("quiet-new", [], "2026-11-09T00:00:00Z"),
      item("flagged", ["inactive"]),
      item("quiet-old", [], "2026-11-01T00:00:00Z"),
    ];

    expect(ids(rankPullRequests(items))).toEqual(["flagged", "quiet-old", "quiet-new"]);
  });

  it("returns 0 for a full tie, so equal PRs keep their original order", () => {
    const a = item("a", ["ciFailing"]);
    const b = item("b", ["ciFailing"]);

    expect(compareByRank(a, b)).toBe(0);
    expect(ids(rankPullRequests([a, b]))).toEqual(["a", "b"]);
  });

  it("does not change the input array or its items", () => {
    const items = [item("low", ["inactive"]), item("high", ["reviewRequested"])];
    const snapshot = structuredClone(items);
    items.forEach(Object.freeze);
    Object.freeze(items);

    const ranked = rankPullRequests(items);

    expect(ranked).not.toBe(items);
    expect(items).toEqual(snapshot);
    expect(ids(ranked)).toEqual(["high", "low"]);
  });
});

describe("hasFlags", () => {
  it("is true with at least one flag", () => {
    expect(hasFlags([flag("inactive")])).toBe(true);
    expect(hasFlags([flag("ciFailing"), flag("inactive")])).toBe(true);
  });

  it("is false with no flags or no value", () => {
    expect(hasFlags([])).toBe(false);
    expect(hasFlags(undefined)).toBe(false);
  });
});
