import { describe, expect, it } from "vitest";

import { hasMoreToScrollRight } from "./scroll-hint";

describe("hasMoreToScrollRight", () => {
  it.each([
    [{ scrollWidth: 2000, clientWidth: 1000, scrollLeft: 0 }, true],
    [{ scrollWidth: 2000, clientWidth: 1000, scrollLeft: 500 }, true],
    [{ scrollWidth: 2000, clientWidth: 1000, scrollLeft: 1000 }, false],
    [{ scrollWidth: 2000, clientWidth: 1000, scrollLeft: 999.5 }, false],
    [{ scrollWidth: 1000, clientWidth: 1000, scrollLeft: 0 }, false],
  ])("for %j returns %s", (metrics, expected) => {
    expect(hasMoreToScrollRight(metrics)).toBe(expected);
  });
});
