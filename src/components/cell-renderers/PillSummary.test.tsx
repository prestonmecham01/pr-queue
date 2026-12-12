import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PillSummary } from "./LabelsCell";
import { FLAG_DISPLAYS } from "./lookups";

const toItems = (names: string[]) => names.map((name) => ({ name, color: "#0075ca" }));

const flagNames = [
  FLAG_DISPLAYS.reviewRequested.label,
  FLAG_DISPLAYS.changesRequested.label,
  FLAG_DISPLAYS.ciFailing.label,
  FLAG_DISPLAYS.inactive.label,
];
const labelNames = ["bug", "docs", "activerecord", "needs work"];

const visible = (container: HTMLElement) => container.querySelector('[aria-hidden="true"]');
const spoken = (container: HTMLElement) => container.querySelector(".sr-only");

const shownText = (container: HTMLElement) =>
  [...(visible(container)?.children ?? [])]
    .filter((child) => !child.hasAttribute("data-measure"))
    .map((child) => child.textContent);

describe.each([
  ["flags", flagNames],
  ["labels", labelNames],
])("PillSummary with %s", (_noun, names) => {
  it.each([
    [1, ""],
    [2, "+1"],
    [4, "+3"],
  ])("shows the first name and the right count for %i items", (count, plus) => {
    const { container } = render(<PillSummary items={toItems(names.slice(0, count))} />);

    expect(shownText(container).join("")).toBe(`${names[0]}${plus}`);
  });

  it.each([1, 2, 4])("gives assistive technology all %i names in order", (count) => {
    const { container } = render(<PillSummary items={toItems(names.slice(0, count))} />);

    expect(spoken(container)?.textContent).toBe(names.slice(0, count).join(", "));
  });
});

describe("PillSummary when the cell is resized", () => {
  // jsdom has no layout, so widths are faked: the cell is `cellWidth`, and each
  // pill or "+N" is 50px.
  let cellWidth = 0;
  let resize = () => {};
  const disconnect = vi.fn();

  function fakeLayout(initialWidth: number) {
    cellWidth = initialWidth;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return { width: this.getAttribute("aria-hidden") ? cellWidth : 50 } as DOMRect;
    });
  }

  function resizeTo(width: number) {
    cellWidth = width;
    act(() => resize());
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    disconnect.mockClear();
  });

  it("shows every pill and no +N on first render when all fit", () => {
    fakeLayout(500);
    const { container } = render(<PillSummary items={toItems(labelNames)} />);

    expect(shownText(container)).toEqual(labelNames);
  });

  it("changes the pills and N as the width changes, keeping the hidden text", () => {
    fakeLayout(500);
    const { container } = render(<PillSummary items={toItems(labelNames)} />);
    const before = spoken(container)?.textContent;

    resizeTo(100);
    expect(shownText(container)).toEqual(["bug", "+3"]);

    resizeTo(150);
    expect(shownText(container)).toEqual(["bug", "docs", "+2"]);

    resizeTo(500);
    expect(shownText(container)).toEqual(labelNames);
    expect(spoken(container)?.textContent).toBe(before);
  });

  it("stops observing on unmount", () => {
    fakeLayout(500);
    const { unmount } = render(<PillSummary items={toItems(labelNames)} />);

    unmount();

    expect(disconnect).toHaveBeenCalled();
  });
});

describe("PillSummary with no items", () => {
  it("renders nothing", () => {
    const { container } = render(<PillSummary items={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
