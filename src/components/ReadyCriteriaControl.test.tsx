import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FLAG_CONFIG, type ReadyToMergeCriteria } from "@/data/get-flags";

import { ReadyCriteriaControl } from "./ReadyCriteriaControl";

const allOn = FLAG_CONFIG.readyToMerge;
const allOff: ReadyToMergeCriteria = {
  requireApproved: false,
  requireCiPassing: false,
  requireNotDraft: false,
  requireNoChangeRequests: false,
};

function renderControl(criteria = allOn) {
  const onChange = vi.fn();
  render(
    <>
      <ReadyCriteriaControl criteria={criteria} onChange={onChange} readyCount={3} />
      <button type="button">Outside</button>
    </>,
  );
  return onChange;
}

const button = () => screen.getByRole("button", { name: "Merge Criteria" });
const panel = () => screen.queryByRole("group", { name: "Ready to merge requires" });

describe("ReadyCriteriaControl", () => {
  it("opens and closes from its button", () => {
    renderControl();
    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(panel()).not.toBeInTheDocument();

    fireEvent.click(button());
    expect(button()).toHaveAttribute("aria-expanded", "true");
    expect(panel()).toBeInTheDocument();

    fireEvent.click(button());
    expect(panel()).not.toBeInTheDocument();
  });

  it("shows four checked checkboxes by default and the review decision note", () => {
    renderControl();
    fireEvent.click(button());

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(4);
    checkboxes.forEach((checkbox) => expect(checkbox).toBeChecked());
    expect(panel()).toHaveAccessibleDescription(/which can be empty on repositories/);
    expect(screen.queryByText(/No criteria are selected/)).not.toBeInTheDocument();
  });

  it.each([
    ["Approved", "requireApproved"],
    ["CI not failing", "requireCiPassing"],
    ["Not a draft", "requireNotDraft"],
    ["No open change requests", "requireNoChangeRequests"],
  ])("changes only its own criterion when %s is unchecked", (name, key) => {
    const onChange = renderControl();
    fireEvent.click(button());

    fireEvent.click(screen.getByRole("checkbox", { name }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...allOn, [key]: false });
  });

  it("says the flag won't appear when nothing is checked", () => {
    renderControl(allOff);
    fireEvent.click(button());

    expect(screen.getByText(/the Ready to Merge flag won't appear/)).toBeVisible();
  });

  it("closes on Escape and returns focus to the button", () => {
    renderControl();
    fireEvent.click(button());
    const checkbox = screen.getByRole("checkbox", { name: "Approved" });
    checkbox.focus();

    fireEvent.keyDown(checkbox, { key: "Escape" });

    expect(panel()).not.toBeInTheDocument();
    expect(button()).toHaveFocus();
  });

  it("closes on a press outside, but not on one inside", () => {
    renderControl();
    fireEvent.click(button());

    fireEvent.pointerDown(screen.getByText("Ready to merge: 3"));
    expect(panel()).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(panel()).not.toBeInTheDocument();
  });

  it("closes when focus moves outside", () => {
    renderControl();
    fireEvent.click(button());

    fireEvent.focusIn(screen.getByRole("button", { name: "Outside" }));

    expect(panel()).not.toBeInTheDocument();
  });
});
