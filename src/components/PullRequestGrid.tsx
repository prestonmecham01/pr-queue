"use client";

import {
  ClientSideRowModelModule,
  enableDevValidations,
  type ColDef,
  type GetRowIdParams,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";
import { useMemo } from "react";

import { FLAG_CONFIG, getFlags } from "@/data/get-flags";
import type { PullRequest } from "@/data/pull-request";

import { CiCell } from "./cell-renderers/CiCell";
import { DateCell } from "./cell-renderers/DateCell";
import { DraftCell } from "./cell-renderers/DraftCell";
import { FlagsCell } from "./cell-renderers/FlagsCell";
import { formatFlags } from "./cell-renderers/formatters";
import type { GridContext } from "./cell-renderers/grid-context";
import { LabelsCell } from "./cell-renderers/LabelsCell";
import { LinesChangedCell } from "./cell-renderers/LinesChangedCell";
import { EMPTY } from "./cell-renderers/lookups";
import { ReviewDecisionCell } from "./cell-renderers/ReviewDecisionCell";

if (process.env.NODE_ENV !== "production") {
  enableDevValidations();
}

const modules = [ClientSideRowModelModule];

const defaultColDef: ColDef<PullRequest> = {
  cellDataType: false,   // Plain text in every cell. Without this, AG Grid infers a type per column and shows booleans such as isDraft as checkboxes.
  valueFormatter: ({ value }) => String(value ?? EMPTY),
};

const columnDefs: ColDef<PullRequest>[] = [
  { headerName: "#", field: "number" },
  {
    headerName: "Flags",
    colId: "flags",
    cellRenderer: FlagsCell,
    valueGetter: ({ data, context }) =>
      data ? getFlags(data, context.now, FLAG_CONFIG, context.viewerLogin) : undefined,
    valueFormatter: ({ value }) => formatFlags(value ?? []),
    sortable: false,
    filter: false,
  },
  { headerName: "Title", field: "title" },
  { headerName: "Author", field: "author" },
  { headerName: "Draft", field: "isDraft", cellRenderer: DraftCell },
  { headerName: "Created", field: "createdAt", cellRenderer: DateCell },
  { headerName: "Updated", field: "updatedAt", cellRenderer: DateCell },
  {
    headerName: "Lines changed",
    colId: "linesChanged",
    cellRenderer: LinesChangedCell,
    valueGetter: ({ data }) => (data ? `+ ${data.additions} - ${data.deletions}` : undefined),
  },
  { headerName: "Review decision", field: "reviewDecision", cellRenderer: ReviewDecisionCell },
  {
    headerName: "Labels",
    colId: "labels",
    cellRenderer: LabelsCell,
    valueGetter: ({ data }) => data?.labels.map((label) => label.name).join(", "),
  },
  { headerName: "CI", field: "ciState", cellRenderer: CiCell },
  { headerName: "Comments", field: "commentCount" },
  {
    headerName: "Last comment",
    colId: "lastComment",
    cellRenderer: DateCell,
    // All dates are UTC ISO strings, so sorting as text sorts by time.
    // An empty array gives undefined.
    valueGetter: ({ data }) => (data ? [...data.recentCommentDates].sort().at(-1) : undefined),
  },
  { headerName: "Last commit", field: "lastCommitDate", cellRenderer: DateCell },
];

const getRowId = ({ data }: GetRowIdParams<PullRequest>) => String(data.number);

type Props = { rows: PullRequest[]; now: Date; viewerLogin: string };

export function PullRequestGrid({ rows, now, viewerLogin }: Props) {
  const context = useMemo<GridContext>(() => ({ now, viewerLogin }), [now, viewerLogin]);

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
          context={context}
          // Renders all 14 columns even when off screen. Tests need this
          // because jsdom has no layout.
          // may change this once more testing modalities are added
          suppressColumnVirtualisation
        />
      </div>
    </AgGridProvider>
  );
}
