type ScrollMetrics = { scrollWidth: number; clientWidth: number; scrollLeft: number };

// Browsers report fractional positions, so a gap under 1px does not count.
export function hasMoreToScrollRight({ scrollWidth, clientWidth, scrollLeft }: ScrollMetrics) {
  return scrollWidth - clientWidth - scrollLeft > 1;
}
