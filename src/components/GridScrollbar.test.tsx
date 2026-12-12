import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GridScrollbar } from "./GridScrollbar";

const slider = (container: HTMLElement) => container.querySelector("input");

describe("GridScrollbar", () => {
  it("reports the new scroll position when the slider moves", () => {
    const onScroll = vi.fn();
    const { container } = render(
      <GridScrollbar scrollLeft={0} maxScrollLeft={1000} onScroll={onScroll} width="100%" />,
    );

    fireEvent.change(slider(container)!, { target: { value: "250" } });

    expect(onScroll).toHaveBeenCalledWith(250);
  });

  it("follows the grid's scroll position and stays out of the Tab order", () => {
    const { container } = render(
      <GridScrollbar scrollLeft={400} maxScrollLeft={1000} onScroll={vi.fn()} width="100%" />,
    );

    expect(slider(container)).toHaveValue("400");
    expect(slider(container)).toHaveAttribute("tabindex", "-1");
    expect(slider(container)).toHaveAttribute("aria-hidden", "true");
  });

  it("renders nothing when there is nothing to scroll", () => {
    const { container } = render(
      <GridScrollbar scrollLeft={0} maxScrollLeft={0} onScroll={vi.fn()} width="100%" />,
    );

    expect(slider(container)).not.toBeInTheDocument();
  });
});
