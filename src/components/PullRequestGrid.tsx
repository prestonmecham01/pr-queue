"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ClientSideRowModelModule,
  enableDevValidations,
  ExternalFilterModule,
  type ColDef,
  type GetRowIdParams,
  type IRowNode,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";

import { FLAG_CONFIG, getFlags, type Flag } from "@/data/get-flags";
import type { PullRequest } from "@/data/pull-request";
import { compareByRank, hasFlags } from "@/data/rank-pull-requests";

import { AttentionToggle, type View } from "./AttentionToggle";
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

const modules = [ClientSideRowModelModule, ExternalFilterModule];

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
    // Reads the flags computed once in PullRequestGrid. It does not call getFlags.
    valueGetter: ({ data, context }) => (data ? context.flagsByNumber.get(data.number) : undefined),
    valueFormatter: ({ value }) => formatFlags(value ?? []),
    // Click cycle: priority, reversed priority, GitHub order, priority again.
    sort: "asc", // Starts in priority order.
    sortingOrder: ["asc", "desc", null],
    // The grid reverses this result itself for "desc", so it is not reversed here.
    comparator: (flagsA: Flag[] | undefined, flagsB: Flag[] | undefined, nodeA, nodeB) =>
      compareByRank(
        { flags: flagsA ?? [], updatedAt: nodeA.data?.updatedAt ?? "" },
        { flags: flagsB ?? [], updatedAt: nodeB.data?.updatedAt ?? "" },
      ),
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

type Props = {
  rows: PullRequest[];
  now: Date;
  viewerLogin: string;
  // Called when the number of visible rows changes, not on the first render.
  onVisibleCountChange?: (count: number) => void;
  actions?: ReactNode;
};

export function PullRequestGrid({
  rows,
  now,
  viewerLogin,
  onVisibleCountChange,
  actions,
}: Props) {
  const [view, setView] = useState<View>("attention");

  const flagsByNumber = useMemo(
    () => new Map(rows.map((row) => [row.number, getFlags(row, now, FLAG_CONFIG, viewerLogin)])),
    [rows, now, viewerLogin],
  );
  const attentionCount = useMemo(
    () => [...flagsByNumber.values()].filter(hasFlags).length,
    [flagsByNumber],
  );
  const visibleCount = view === "attention" ? attentionCount : rows.length;

  const context = useMemo<GridContext>(
    () => ({ now, viewerLogin, flagsByNumber }),
    [now, viewerLogin, flagsByNumber],
  );

  const isExternalFilterPresent = () => view === "attention";
  const doesExternalFilterPass = (node: IRowNode<PullRequest>) =>
    node.data !== undefined && hasFlags(flagsByNumber.get(node.data.number));

  const previous = useRef({ rows, count: visibleCount });

  useEffect(() => {
    const { rows: previousRows, count: previousCount } = previous.current;
    previous.current = { rows, count: visibleCount };
    if (previousRows !== rows || previousCount === visibleCount) return;
    onVisibleCountChange?.(visibleCount);
  }, [rows, visibleCount, onVisibleCountChange]);

  return (
    <AgGridProvider modules={modules}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AttentionToggle
          view={view}
          onChange={setView}
          attentionCount={attentionCount}
          allCount={rows.length}
        />
        {actions}
      </div>
      {view === "attention" && rows.length > 0 && attentionCount === 0 && (
        <p>Nothing needs attention</p>
      )}
      {/* The grid fills its parent, so the parent needs a fixed height. */}
      <div style={{ height: 600 }}>
        <AgGridReact<PullRequest>
          rowModelType="clientSide"  // default row model type, here for clarity
          rowData={rows}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          getRowId={getRowId}
          context={context}
          isExternalFilterPresent={isExternalFilterPresent}
          doesExternalFilterPass={doesExternalFilterPass}
          // Renders all 14 columns even when off screen. Tests need this
          // because jsdom has no layout.
          // may change this once more testing modalities are added
          suppressColumnVirtualisation
        />
      </div>
    </AgGridProvider>
  );
}
