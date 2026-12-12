type Props = {
  scrollLeft: number;
  maxScrollLeft: number;
  onScroll: (scrollLeft: number) => void;
  width: string;
};

// A stand-in for the grid's horizontal scrollbar when the system hides scrollbars.
// Pointer only, like a scrollbar: keyboard users scroll with the grid's arrow keys.
export function GridScrollbar({ scrollLeft, maxScrollLeft, onScroll, width }: Props) {
  if (maxScrollLeft < 1) return null;

  return (
    <input
      type="range"
      aria-hidden="true"
      tabIndex={-1}
      className="grid-scrollbar"
      style={{ width }}
      min={0}
      max={maxScrollLeft}
      step="any"
      value={scrollLeft}
      onChange={(event) => onScroll(Number(event.target.value))}
    />
  );
}
