import { describe, expect, it } from "vitest";

import { countVisiblePills } from "./count-visible-pills";

const GAP = 4;
// 20px for one digit, 28px for two.
const countWidth = (hidden: number) => (hidden < 10 ? 20 : 28);
const fit = (pills: number[], container: number) =>
  countVisiblePills(pills, GAP, countWidth, container);

describe("countVisiblePills", () => {
  it("shows every pill when they all fit, without reserving room for +N", () => {
    expect(fit([50, 50, 50], 158)).toBe(3);
  });

  it("shows only the first when a second would not fit", () => {
    expect(fit([50, 50, 50], 90)).toBe(1);
  });

  it("counts an exact fit, including the gaps and +N", () => {
    // 50 + 4 + 50 + 4 + 20
    expect(fit([50, 50, 50], 128)).toBe(2);
  });

  it("drops a pill when one pixel short", () => {
    expect(fit([50, 50, 50], 127)).toBe(1);
  });

  it("uses the wider +N once the hidden count reaches two digits", () => {
    // 2 shown + 9 hidden: 30 + 4 + 30 + 4 + 20 = 88
    expect(fit(Array(11).fill(30), 88)).toBe(2);
    // 2 shown + 10 hidden needs 96, so only 1 fits in 88.
    expect(fit(Array(12).fill(30), 88)).toBe(1);
    expect(fit(Array(12).fill(30), 96)).toBe(2);
  });

  it("shows a single item even when it is wider than the cell", () => {
    expect(fit([300], 100)).toBe(1);
  });

  it("still shows the first pill when it does not fit beside +N", () => {
    expect(fit([300, 50], 100)).toBe(1);
  });

  it("shows nothing when there are no pills", () => {
    expect(fit([], 100)).toBe(0);
  });
});
