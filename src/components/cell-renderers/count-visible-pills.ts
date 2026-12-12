// Browsers report fractional widths, and adding them can drift by a tiny amount.
const TOLERANCE = 0.01;

export function countVisiblePills(
  pillWidths: number[],
  gap: number,
  countWidth: (hidden: number) => number,
  containerWidth: number,
): number {
  for (let shown = pillWidths.length; shown > 1; shown--) {
    const hidden = pillWidths.length - shown;
    const pills = pillWidths.slice(0, shown).reduce((total, width) => total + width, 0);
    const count = hidden > 0 ? gap + countWidth(hidden) : 0;

    if (pills + gap * (shown - 1) + count <= containerWidth + TOLERANCE) return shown;
  }

  return Math.min(pillWidths.length, 1);
}
