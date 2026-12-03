"use client";

import {
  ClientSideRowModelModule,
  enableDevValidations,
  type ColDef,
  type GetRowIdParams,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

if (process.env.NODE_ENV !== "production") {
  enableDevValidations();
}

const modules = [ClientSideRowModelModule];

// Plain text in every cell. Without this, AG Grid infers a type per column
// and shows booleans such as isDraft as checkboxes.
const defaultColDef: ColDef<PullRequest> = { cellDataType: false };

const columnDefs: ColDef<PullRequest>[] = [
  { headerName: "#", field: "number" },
  { headerName: "Title", field: "title" },
  { headerName: "Author", field: "author" },
  { headerName: "Draft", field: "isDraft" },
  { headerName: "Created", field: "createdAt" },
  { headerName: "Updated", field: "updatedAt" },
  {
    headerName: "Lines changed",
    colId: "linesChanged",
    valueGetter: ({ data }) => (data ? `+ ${data.additions} - ${data.deletions}` : undefined),
  },
  { headerName: "Review decision", field: "reviewDecision" },
  {
    headerName: "Labels",
    colId: "labels",
    valueGetter: ({ data }) => data?.labels.map((label) => label.name).join(", "),
  },
  { headerName: "CI", field: "ciState" },
  { headerName: "Comments", field: "commentCount" },
  {
    headerName: "Last comment",
    colId: "lastComment",
    // All dates are UTC ISO strings, so sorting as text sorts by time.
    // An empty array gives undefined.
    valueGetter: ({ data }) => (data ? [...data.recentCommentDates].sort().at(-1) : undefined),
  },
  { headerName: "Last commit", field: "lastCommitDate" },
];

const getRowId = ({ data }: GetRowIdParams<PullRequest>) => String(data.number);

export function PullRequestGrid({ rows }: { rows: PullRequest[] }) {
  return (
    <AgGridProvider modules={modules}>
      {/* The grid fills its parent, so the parent needs a fixed height. */}
      <div style={{ height: 600 }}>
        <AgGridReact<PullRequest>
          rowModelType="clientSide"  // default row model type, here for clarity
          rowData={rows}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          getRowId={getRowId}
          // Renders all 13 columns even when off screen. Tests need this
          // because jsdom has no layout.
          // may change this once more testing modalities are added
          suppressColumnVirtualisation
        />
      </div>
    </AgGridProvider>
  );
}
