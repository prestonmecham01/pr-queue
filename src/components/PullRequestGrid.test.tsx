import { render, screen } from "@testing-library/react";
import { agTestIdFor, setupAgTestIds } from "ag-grid-community";
import { beforeAll, describe, expect, it } from "vitest";

import { PullRequestGrid } from "./PullRequestGrid";
import { gridRows } from "./pull-request-rows.fixture";

const columns = [
  ["number", "#"],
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
  ["201", "Add retry to the sync job", "user-a", "false", "2026-11-01T09:00:00Z", "2026-11-02T09:00:00Z", "+ 120 - 14", "APPROVED", "enhancement", "SUCCESS", "1", "2026-11-01T10:00:00Z", "2026-11-01T08:00:00Z"],
  ["202", "Update dependency versions", "user-b", "false", "2026-11-03T09:00:00Z", "2026-11-09T09:00:00Z", "+ 30 - 28", "CHANGES_REQUESTED", "bug, docs", "FAILURE", "12", "2026-11-09T09:00:00Z", "2026-11-03T08:00:00Z"],
  ["203", "WIP: new settings page", "user-c", "true", "2026-11-10T09:00:00Z", "2026-11-11T09:00:00Z", "+ 640 - 80", "REVIEW_REQUIRED", "", "PENDING", "0", "", "2026-11-11T08:00:00Z"],
  ["204", "Fix typo in README", "user-a", "false", "2026-11-12T09:00:00Z", "2026-11-13T09:00:00Z", "+ 1 - 1", "", "", "NONE", "0", "", ""],
  ["205", "Remove unused helper", "", "false", "2026-11-14T09:00:00Z", "2026-11-15T09:00:00Z", "+ 0 - 45", "REVIEW_REQUIRED", "", "ERROR", "2", "2026-11-15T09:00:00Z", "2026-11-14T08:00:00Z"],
  ["206", "Rename a file", "user-b", "false", "2026-11-16T09:00:00Z", "2026-11-17T09:00:00Z", "+ 0 - 0", "APPROVED", "", "EXPECTED", "0", "", "2026-11-16T08:00:00Z"],
];

// Adds data-testid attributes to the grid, so tests can find cells.
beforeAll(() => setupAgTestIds());

async function renderGrid() {
  render(<PullRequestGrid rows={gridRows} />);
  // The grid renders after the first paint, so wait for the first cell.
  await screen.findByTestId(agTestIdFor.cell("201", "number"));
}

describe("PullRequestGrid", () => {
  it("shows the 13 column headers in order", async () => {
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
});
