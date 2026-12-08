import { render, screen } from "@testing-library/react";
import { agTestIdFor, setupAgTestIds } from "ag-grid-community";
import { beforeAll, describe, expect, it } from "vitest";

import { PullRequestGrid } from "./PullRequestGrid";
import { gridRows } from "./pull-request-rows.fixture";

// Fixed, so relative times in the expected cells never change.
const NOW = new Date("2026-12-01T09:00:00Z");

const columns = [
  ["number", "#"],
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
];

const expectedRows = [
  ["201", "Inactive 7d+Inactive 7d+", "Add retry to the sync job", "user-a", "—", "1 month ago", "4 weeks ago", "+120−14120 added, 14 removed", "Approved", "enhancementenhancement", "Success", "1", "4 weeks ago", "1 month ago"],
  ["202", "Changes RequestedCI FailingInactive 7d+Changes Requested, CI Failing, Inactive 7d+", "Update dependency versions", "user-b", "—", "4 weeks ago", "3 weeks ago", "+30−2830 added, 28 removed", "Changes Requested", "bugdocsbug, docs", "Failure", "12", "3 weeks ago", "4 weeks ago"],
  ["203", "Inactive 7d+Inactive 7d+", "WIP: new settings page", "user-c", "Draft", "3 weeks ago", "2 weeks ago", "+640−80640 added, 80 removed", "Review Required", "—", "Pending", "0", "—", "2 weeks ago"],
  ["204", "Inactive 7d+Inactive 7d+", "Fix typo in README", "user-a", "—", "2 weeks ago", "2 weeks ago", "+1−11 added, 1 removed", "—", "—", "No CI", "0", "—", "—"],
  ["205", "CI FailingInactive 7d+CI Failing, Inactive 7d+", "Remove unused helper", "—", "—", "2 weeks ago", "2 weeks ago", "−4545 removed", "Review Required", "—", "Error", "2", "2 weeks ago", "2 weeks ago"],
  ["206", "Inactive 7d+Inactive 7d+", "Rename a file", "user-b", "—", "2 weeks ago", "2 weeks ago", "—", "Approved", "—", "Expected", "0", "—", "2 weeks ago"],
];

// Adds data-testid attributes to the grid, so tests can find cells.
beforeAll(() => setupAgTestIds());

async function renderGrid() {
  render(<PullRequestGrid rows={gridRows} now={NOW} viewerLogin="user-b" />);
  // The grid renders after the first paint, so wait for the first cell.
  await screen.findByTestId(agTestIdFor.cell("201", "number"));
}

describe("PullRequestGrid", () => {
  it("shows the 14 column headers in order", async () => {
    await renderGrid();

    for (const [colId, headerName] of columns) {
      expect(screen.getByTestId(agTestIdFor.headerCell(colId))).toHaveTextContent(headerName);
    }
    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent?.trim());
    expect(headers).toEqual(columns.map(([, headerName]) => headerName));
  });

  it.each(expectedRows)("shows the expected cells for PR %s", async (...cells) => {
    await renderGrid();

    const rowId = cells[0];
    const shown = columns.map(([colId]) => screen.getByTestId(agTestIdFor.cell(rowId, colId)).textContent);
    expect(shown).toEqual(cells);
  });

  it("shows a dash for a PR with no flags", async () => {
    const quiet = { ...gridRows[0], updatedAt: NOW.toISOString() };
    render(<PullRequestGrid rows={[quiet]} now={NOW} viewerLogin="user-b" />);

    expect(await screen.findByTestId(agTestIdFor.cell("201", "flags"))).toHaveTextContent("—");
  });

  it("uses the time and viewer login that arrive with the rows", async () => {
    const { rerender } = render(<PullRequestGrid rows={[]} now={new Date(0)} viewerLogin="" />);
    await screen.findByTestId(agTestIdFor.headerCell("flags"));

    rerender(<PullRequestGrid rows={gridRows} now={NOW} viewerLogin="user-b" />);

    const cell = await screen.findByTestId(agTestIdFor.cell("202", "flags"));
    expect(cell).toHaveTextContent("Changes Requested, CI Failing, Inactive 7d+");
  });
});
