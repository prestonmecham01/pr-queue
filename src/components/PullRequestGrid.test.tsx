import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { agTestIdFor, setupAgTestIds } from "ag-grid-community";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { PullRequestGrid } from "./PullRequestGrid";
import { gridRows } from "./pull-request-rows.fixture";

// Fixed, so relative times in the expected cells never change.
const NOW = new Date("2026-12-01T09:00:00Z");

const columns = [
  ["number", "PR #"],
  ["flags", "Flags"],
  ["title", "Title"],
  ["author", "Author"],
  ["isDraft", "Draft"],
  ["createdAt", "Created"],
  ["updatedAt", "Updated"],
  ["linesChanged", "Lines changed"],
  ["reviewDecision", "Review decision"],
  ["labels", "Labels"],
  ["ciState", "CI"],
  ["commentCount", "Comments"],
  ["lastComment", "Last comment"],
  ["lastCommitDate", "Last commit"],
  ["details", "Details"],
];

const DETAILS_CELL =
  "DetailsOpens a dialog with the details for this pull request. Press Enter or Space.";

const expectedRows = [
  ["201", "Inactive 7d+Inactive 7d+", "Add retry to the sync job", "user-a", "—None", "1 month ago", "4 weeks ago", "+120−14120 added, 14 removed", "Approved", "enhancementenhancement", "Success", "1", "4 weeks ago", "1 month ago", DETAILS_CELL],
  ["202", "Changes Requested+2Changes Requested, CI Failing, Inactive 7d+", "Update dependency versions", "user-b", "—None", "4 weeks ago", "3 weeks ago", "+30−2830 added, 28 removed", "Changes Requested", "bug+1bug, docs", "Failure", "12", "3 weeks ago", "4 weeks ago", DETAILS_CELL],
  ["203", "Inactive 7d+Inactive 7d+", "WIP: new settings page", "user-c", "Draft", "3 weeks ago", "2 weeks ago", "+640−80640 added, 80 removed", "Review Required", "—None", "Pending", "0", "—None", "2 weeks ago", DETAILS_CELL],
  ["204", "Inactive 7d+Inactive 7d+", "Fix typo in README", "user-a", "—None", "2 weeks ago", "2 weeks ago", "+1−11 added, 1 removed", "—None", "—None", "No CI", "0", "—None", "—None", DETAILS_CELL],
  ["205", "CI Failing+1CI Failing, Inactive 7d+", "Remove unused helper", "—None", "—None", "2 weeks ago", "2 weeks ago", "−4545 removed", "Review Required", "—None", "Error", "2", "2 weeks ago", "2 weeks ago", DETAILS_CELL],
  ["206", "Ready to Merge+1Ready to Merge, Inactive 7d+", "Rename a file", "user-b", "—None", "2 weeks ago", "2 weeks ago", "—None", "Approved", "—None", "Expected", "0", "—None", "2 weeks ago", DETAILS_CELL],
];

// Adds data-testid attributes to the grid, so tests can find cells.
beforeAll(() => setupAgTestIds());

async function renderGrid() {
  render(<PullRequestGrid rows={gridRows} now={NOW} viewerLogin="user-b" />);
  // The grid renders after the first paint, so wait for the first cell.
  await screen.findByTestId(agTestIdFor.cell("201", "number"));
}

function cellText(cell: HTMLElement) {
  const copy = cell.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("[data-measure]").forEach((node) => node.remove());
  return copy.textContent;
}

describe("PullRequestGrid", () => {
  it("shows the 15 column headers in order", async () => {
    await renderGrid();

    for (const [colId, headerName] of columns) {
      expect(screen.getByTestId(agTestIdFor.headerCell(colId))).toHaveTextContent(headerName);
    }

    const headers = screen
      .getAllByRole("columnheader")
      .map((header) => header.querySelector(".ag-header-cell-text")?.textContent);
    expect(headers).toEqual(columns.map(([, headerName]) => headerName));
  });

  it.each(expectedRows)("shows the expected cells for PR %s", async (...cells) => {
    await renderGrid();

    const rowId = cells[0];
    const shown = columns.map(([colId]) => cellText(screen.getByTestId(agTestIdFor.cell(rowId, colId))));
    expect(shown).toEqual(cells);
  });

  it("names each Details button after its PR and opens the panel", async () => {
    await renderGrid();

    const button = screen.getByRole("button", { name: "Details for PR 202" });
    expect(button).toHaveTextContent("Details");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(button);

    const dialog = await screen.findByRole("dialog", { name: "PR #202: Update dependency versions" });
    expect(dialog).toHaveTextContent("Changes requested on your PR");

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it.each(["Enter", " "])("opens the panel when %j is pressed on the focused Details cell", async (key) => {
    await renderGrid();

    fireEvent.keyDown(screen.getByTestId(agTestIdFor.cell("202", "details")), { key });

    expect(await screen.findByRole("dialog", { name: "PR #202: Update dependency versions" })).toBeInTheDocument();
  });

  it("tells a screen reader that the Details button opens a dialog", async () => {
    await renderGrid();

    const button = screen.getByRole("button", { name: "Details for PR 202" });
    expect(button).toHaveAttribute("aria-haspopup", "dialog");
    expect(button).toHaveAccessibleDescription(/Opens a dialog with the details/);
  });

  it("shows a dash for a PR with no flags", async () => {
    const quiet = { ...gridRows[0], updatedAt: NOW.toISOString() };
    render(<PullRequestGrid rows={[quiet]} now={NOW} viewerLogin="user-b" />);

    fireEvent.click(screen.getByRole("radio", { name: "All (1)" }));

    expect(await screen.findByTestId(agTestIdFor.cell("201", "flags"))).toHaveTextContent("—None");
  });

  it("uses the time and viewer login that arrive with the rows", async () => {
    const { rerender } = render(<PullRequestGrid rows={[]} now={new Date(0)} viewerLogin="" />);
    await screen.findByTestId(agTestIdFor.headerCell("flags"));

    rerender(<PullRequestGrid rows={gridRows} now={NOW} viewerLogin="user-b" />);

    const cell = await screen.findByTestId(agTestIdFor.cell("202", "flags"));
    expect(cell).toHaveTextContent("Changes Requested, CI Failing, Inactive 7d+");
  });

  it("redraws the Flags cells when only the viewer changes", async () => {
    const { rerender } = render(<PullRequestGrid rows={gridRows} now={NOW} viewerLogin="user-b" />);
    const before = await screen.findByTestId(agTestIdFor.cell("202", "flags"));
    expect(before).toHaveTextContent("Changes Requested, CI Failing, Inactive 7d+");

    rerender(<PullRequestGrid rows={gridRows} now={NOW} viewerLogin="user-a" />);

    const flagsCell = () => screen.getByTestId(agTestIdFor.cell("202", "flags"));
    await waitFor(() => expect(flagsCell()).not.toHaveTextContent("Changes Requested"));
    expect(flagsCell()).toHaveTextContent("CI Failing, Inactive 7d+");
  });

  it("re-sorts by priority when the viewer changes", async () => {
    const rows = gridRows.map((row) =>
      row.number === 204 ? { ...row, requestedReviewers: [{ kind: "User" as const, name: "user-x" }] } : row,
    );
    const firstRowId = () =>
      screen
        .getAllByRole("row")
        .find((row) => row.getAttribute("row-index") === "0" && row.getAttribute("row-id"))
        ?.getAttribute("row-id");
    const { rerender } = render(<PullRequestGrid rows={rows} now={NOW} viewerLogin="user-b" />);
    await screen.findByTestId(agTestIdFor.cell("201", "number"));
    expect(firstRowId()).toBe("206");

    rerender(<PullRequestGrid rows={rows} now={NOW} viewerLogin="user-x" />);

    await waitFor(() => expect(firstRowId()).toBe("204"));
  });

  describe("Needs attention view", () => {
    const quiet = { ...gridRows[0], number: 207, updatedAt: NOW.toISOString() };
    const rowsWithQuiet = [...gridRows, quiet];

    // Row ids in the order the grid shows them. The grid reuses row elements,
    // so DOM order is not display order. Its row-index attribute is.
    function shownIds() {
      return screen
        .getAllByRole("row")
        .filter((row) => row.getAttribute("row-id") !== null)
        .sort((a, b) => Number(a.getAttribute("row-index")) - Number(b.getAttribute("row-index")))
        .map((row) => row.getAttribute("row-id"));
    }

    it("starts on Needs attention with counts, hiding unflagged rows", async () => {
      render(<PullRequestGrid rows={rowsWithQuiet} now={NOW} viewerLogin="user-b" />);
      await screen.findByTestId(agTestIdFor.cell("201", "number"));

      expect(screen.getByRole("group", { name: "Show" })).toBeInTheDocument();
      expect(screen.getByRole("radio", { name: "Needs attention (6)" })).toBeChecked();
      expect(screen.getByRole("radio", { name: "All (7)" })).not.toBeChecked();
      expect(shownIds()).not.toContain("207");
      expect(shownIds()).toHaveLength(6);
    });

    it("shows every row after choosing All", async () => {
      render(<PullRequestGrid rows={rowsWithQuiet} now={NOW} viewerLogin="user-b" />);
      await screen.findByTestId(agTestIdFor.cell("201", "number"));

      fireEvent.click(screen.getByRole("radio", { name: "All (7)" }));

      await waitFor(() => expect(shownIds()).toHaveLength(7));
      expect(screen.getByRole("radio", { name: "All (7)" })).toBeChecked();
      expect(shownIds().at(-1)).toBe("207");
    });

    it("sorts Flags in priority order first, and keeps rowData order", async () => {
      const rows = [...rowsWithQuiet];
      render(<PullRequestGrid rows={rows} now={NOW} viewerLogin="user-b" />);
      await screen.findByTestId(agTestIdFor.cell("201", "number"));

      expect(screen.getByTestId(agTestIdFor.headerCell("flags"))).toHaveAttribute(
        "aria-sort",
        "ascending",
      );
      // 206 is ready to merge. 202 has changes requested. 205 has CI failing.
      expect(shownIds().slice(0, 3)).toEqual(["206", "202", "205"]);
      expect(rows.map(({ number }) => number)).toEqual([201, 202, 203, 204, 205, 206, 207]);
    });

    it("cycles the Flags sort: priority, reversed, GitHub order, priority", async () => {
      render(<PullRequestGrid rows={rowsWithQuiet} now={NOW} viewerLogin="user-b" />);
      await screen.findByTestId(agTestIdFor.cell("201", "number"));
      fireEvent.click(screen.getByRole("radio", { name: "All (7)" }));
      await waitFor(() => expect(shownIds()).toHaveLength(7));
      const header = screen.getByTestId(agTestIdFor.headerCell("flags"));
      const label = header.querySelector(".ag-header-cell-label") as HTMLElement;
      const priority = shownIds();

      fireEvent.click(label);
      await waitFor(() => expect(header).toHaveAttribute("aria-sort", "descending"));
      await waitFor(() => expect(shownIds()).toEqual([...priority].reverse()));

      fireEvent.click(label);
      await waitFor(() => expect(header).toHaveAttribute("aria-sort", "none"));
      await waitFor(() =>
        expect(shownIds()).toEqual(["201", "202", "203", "204", "205", "206", "207"]),
      );

      fireEvent.click(label);
      await waitFor(() => expect(header).toHaveAttribute("aria-sort", "ascending"));
      await waitFor(() => expect(shownIds()).toEqual(priority));
    });

    it("shows 'Nothing needs attention' only in Needs attention with no flagged rows", async () => {
      render(<PullRequestGrid rows={[quiet]} now={NOW} viewerLogin="user-b" />);
      await screen.findByTestId(agTestIdFor.headerCell("flags"));

      expect(screen.getByText("Nothing needs attention")).toBeVisible();

      fireEvent.click(screen.getByRole("radio", { name: "All (1)" }));
      expect(screen.queryByText("Nothing needs attention")).not.toBeInTheDocument();
    });

    it("reports the visible count when it changes, but not on first render", async () => {
      const onVisibleCountChange = vi.fn();
      const { rerender } = render(
        <PullRequestGrid
          rows={rowsWithQuiet}
          now={NOW}
          viewerLogin="user-b"
          onVisibleCountChange={onVisibleCountChange}
        />,
      );
      await screen.findByTestId(agTestIdFor.cell("201", "number"));
      expect(onVisibleCountChange).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("radio", { name: "All (7)" }));
      expect(onVisibleCountChange).toHaveBeenLastCalledWith(7);

      rerender(
        <PullRequestGrid
          rows={gridRows}
          now={NOW}
          viewerLogin="user-b"
          onVisibleCountChange={onVisibleCountChange}
        />,
      );
      expect(onVisibleCountChange).toHaveBeenCalledTimes(1);
    });

    describe("ready to merge criteria", () => {
      // Its only possible flag is ready to merge, once Approved is off.
      const unapproved = { ...quiet, number: 208, author: "user-b", reviewDecision: null };
      const rowsWithUnapproved = [...rowsWithQuiet, unapproved];
      const approved = () => screen.getByRole("checkbox", { name: "Approved" });

      async function renderWithPanelOpen(onVisibleCountChange?: () => void) {
        render(
          <PullRequestGrid
            rows={rowsWithUnapproved}
            now={NOW}
            viewerLogin="user-b"
            onVisibleCountChange={onVisibleCountChange}
          />,
        );
        await screen.findByTestId(agTestIdFor.cell("201", "number"));
        fireEvent.click(screen.getByRole("button", { name: "Merge Criteria" }));
      }

      it("updates the flags, the filter, the sort and the counts", async () => {
        await renderWithPanelOpen();
        expect(shownIds()).not.toContain("208");
        expect(screen.getByText("Ready to merge: 1")).toBeVisible();

        fireEvent.click(approved());

        await waitFor(() => expect(shownIds().slice(0, 3)).toEqual(["206", "208", "202"]));
        expect(screen.getByRole("radio", { name: "Needs attention (7)" })).toBeChecked();
        expect(screen.getByText("Ready to merge: 2")).toBeVisible();
        // The grid adds test ids on a timer after a row appears, so wait for the cell.
        expect(await screen.findByTestId(agTestIdFor.cell("208", "flags"))).toHaveTextContent(
          "Ready to Merge",
        );

        fireEvent.click(approved());

        await waitFor(() => expect(shownIds()).not.toContain("208"));
        expect(screen.getByRole("radio", { name: "Needs attention (6)" })).toBeChecked();
      });

      it("redraws and re-sorts rows that are already shown in the All view", async () => {
        await renderWithPanelOpen();
        fireEvent.click(screen.getByRole("radio", { name: "All (8)" }));
        await waitFor(() => expect(shownIds()).toHaveLength(8));
        const flagsCell = () => screen.getByTestId(agTestIdFor.cell("208", "flags"));
        expect(await screen.findByTestId(agTestIdFor.cell("208", "flags"))).not.toHaveTextContent("Ready to Merge");

        fireEvent.click(approved());

        await waitFor(() => expect(flagsCell()).toHaveTextContent("Ready to Merge"));
        await waitFor(() => expect(shownIds().slice(0, 2)).toEqual(["206", "208"]));
      });

      it("reports each criteria change once, even when the visible count stays the same", async () => {
        const onVisibleCountChange = vi.fn();
        await renderWithPanelOpen(onVisibleCountChange);

        fireEvent.click(approved());
        expect(onVisibleCountChange.mock.calls).toEqual([[7, 2]]);

        fireEvent.click(screen.getByRole("checkbox", { name: "Not a draft" }));
        expect(onVisibleCountChange.mock.calls).toEqual([[7, 2], [7, 2]]);
      });
    });
  });
});
