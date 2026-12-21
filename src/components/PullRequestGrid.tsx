"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ClientSideRowModelModule,
  enableDevValidations,
  ExternalFilterModule,
  RenderApiModule,
  type CellKeyDownEvent,
  type ColDef,
  type GetRowIdParams,
  type IRowNode,
} from "ag-grid-community";
import { AgGridProvider, AgGridReact } from "ag-grid-react";

import { FLAG_CONFIG, getFlags, type Flag } from "@/data/get-flags";
import type { PullRequest } from "@/data/pull-request";
import { compareByRank, hasFlags } from "@/data/rank-pull-requests";

import { AttentionToggle, type View } from "./AttentionToggle";
import { AuthorCell } from "./cell-renderers/AuthorCell";
import { CiCell } from "./cell-renderers/CiCell";
import { DateCell } from "./cell-renderers/DateCell";
import { DetailsCell } from "./cell-renderers/DetailsCell";
import { DraftCell } from "./cell-renderers/DraftCell";
import { FlagsCell } from "./cell-renderers/FlagsCell";
import { formatFlags } from "./cell-renderers/formatters";
import type { GridContext } from "./cell-renderers/grid-context";
import { LabelsCell } from "./cell-renderers/LabelsCell";
import { LinesChangedCell } from "./cell-renderers/LinesChangedCell";
import { EMPTY } from "./cell-renderers/lookups";
import { ReviewDecisionCell } from "./cell-renderers/ReviewDecisionCell";
import { DetailsPanel } from "./details-panel/DetailsPanel";
import { GridScrollbar } from "./GridScrollbar";
import { ReadyCriteriaControl } from "./ReadyCriteriaControl";
import { hasMoreToScrollRight } from "./scroll-hint";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

if (process.env.NODE_ENV !== "production") {
  enableDevValidations();
}

const DETAILS_COLUMN_WIDTH = 110;
const GRID_BORDER_WIDTH = 1;
const PILL_COLUMN_MIN_WIDTH = 110;
const DATE_COLUMN_WIDTH = 130;

// RenderApiModule is for api.refreshCells.
const modules = [ClientSideRowModelModule, ExternalFilterModule, RenderApiModule];

const defaultColDef: ColDef<PullRequest> = {
  cellDataType: false,   // Plain text in every cell. Without this, AG Grid infers a type per column and shows booleans such as isDraft as checkboxes.
  valueFormatter: ({ value }) => String(value ?? EMPTY),
};

const columnDefs: ColDef<PullRequest>[] = [
  { headerName: "PR #", field: "number", width: 90 },
  {
    headerName: "Flags",
    colId: "flags",
    width: 220,
    minWidth: PILL_COLUMN_MIN_WIDTH,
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
  { headerName: "Title", field: "title", width: 280 },
  { headerName: "Author", field: "author", width: 120, cellRenderer: AuthorCell },
  { headerName: "Draft", field: "isDraft", width: 90, cellRenderer: DraftCell },
  { headerName: "Created", field: "createdAt", width: DATE_COLUMN_WIDTH, cellRenderer: DateCell },
  { headerName: "Updated", field: "updatedAt", width: DATE_COLUMN_WIDTH, cellRenderer: DateCell },
  {
    headerName: "Lines changed",
    colId: "linesChanged",
    width: 140,
    cellRenderer: LinesChangedCell,
    valueGetter: ({ data }) => (data ? `+ ${data.additions} - ${data.deletions}` : undefined),
  },
  { headerName: "Review decision", field: "reviewDecision", width: 170, cellRenderer: ReviewDecisionCell },
  {
    headerName: "Labels",
    colId: "labels",
    width: 200,
    minWidth: PILL_COLUMN_MIN_WIDTH,
    cellRenderer: LabelsCell,
    valueGetter: ({ data }) => data?.labels.map((label) => label.name).join(", "),
  },
  { headerName: "CI", field: "ciState", width: 110, cellRenderer: CiCell },
  { headerName: "Comments", field: "commentCount", width: 120 },
  {
    headerName: "Last comment",
    colId: "lastComment",
    width: DATE_COLUMN_WIDTH,
    cellRenderer: DateCell,
    // All dates are UTC ISO strings, so sorting as text sorts by time.
    valueGetter: ({ data }) => (data ? [...data.recentCommentDates].sort().at(-1) : undefined),
  },
  { headerName: "Last commit", field: "lastCommitDate", width: DATE_COLUMN_WIDTH, cellRenderer: DateCell },
  {
    headerName: "Details",
    colId: "details",
    cellRenderer: DetailsCell,
    pinned: "right",
    lockPinned: true,
    suppressMovable: true,
    sortable: false,
    filter: false,
    resizable: false,
    width: DETAILS_COLUMN_WIDTH,
    minWidth: DETAILS_COLUMN_WIDTH,
    maxWidth: DETAILS_COLUMN_WIDTH,
  },
];

const getRowId = ({ data }: GetRowIdParams<PullRequest>) => String(data.number);

type Props = {
  rows: PullRequest[];
  now: Date;
  viewerLogin: string;
  // Called when the number of visible rows changes, not on the first render.
  // Also called on every criteria change, even if the number stays the same.
  // Only then is readyCount passed.
  onVisibleCountChange?: (count: number, readyCount?: number) => void;
  viewerControl?: ReactNode;
  actions?: ReactNode;
};

export function PullRequestGrid({
  rows,
  now,
  viewerLogin,
  onVisibleCountChange,
  viewerControl,
  actions,
}: Props) {
  const gridRef = useRef<AgGridReact<PullRequest>>(null);
  const [view, setView] = useState<View>("attention");
  const [readyCriteria, setReadyCriteria] = useState(FLAG_CONFIG.readyToMerge);
  const prefersReducedMotion = usePrefersReducedMotion();

  const flagsByNumber = useMemo(() => {
    const config = { ...FLAG_CONFIG, readyToMerge: readyCriteria };
    return new Map(rows.map((row) => [row.number, getFlags(row, now, config, viewerLogin)]));
  }, [rows, now, viewerLogin, readyCriteria]);
  const attentionCount = useMemo(
    () => [...flagsByNumber.values()].filter(hasFlags).length,
    [flagsByNumber],
  );
  const readyCount = useMemo(
    () =>
      [...flagsByNumber.values()].filter((flags) =>
        flags.some(({ type }) => type === "readyToMerge"),
      ).length,
    [flagsByNumber],
  );
  const visibleCount = view === "attention" ? attentionCount : rows.length;

  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const selectedPr = rows.find(({ number }) => number === selectedNumber) ?? null;

  const openDetails = useCallback((number: number) => setSelectedNumber(number), []);
  const closeDetails = useCallback(() => setSelectedNumber(null), []);

  const openOnActivationKey = ({ event, colDef, data }: CellKeyDownEvent<PullRequest>) => {
    const isActivationKey = !!event && "key" in event && (event.key === "Enter" || event.key === " ");
    if (isActivationKey && colDef.colId === "details" && data) openDetails(data.number);
  };

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [scroll, setScroll] = useState({ left: 0, max: 0 });

  // The grid's own scroll container, found by its class name. The grid API has
  // no call that reports the scroll width.
  const getScrollViewport = () =>
    wrapperRef.current?.querySelector<HTMLElement>(".ag-body-horizontal-scroll-viewport");

  const updateScrollHint = useCallback(() => {
    const viewport = getScrollViewport();
    setCanScrollRight(viewport ? hasMoreToScrollRight(viewport) : false);
    setScroll(
      viewport
        ? { left: viewport.scrollLeft, max: viewport.scrollWidth - viewport.clientWidth }
        : { left: 0, max: 0 },
    );
  }, []);

  const scrollGridTo = (left: number) => {
    const viewport = getScrollViewport();
    if (viewport) viewport.scrollLeft = left;
    setScroll((current) => ({ ...current, left }));
  };

  const context = useMemo<GridContext>(
    () => ({ now, viewerLogin, flagsByNumber, openDetails }),
    [now, viewerLogin, flagsByNumber, openDetails],
  );

  const isExternalFilterPresent = () => view === "attention";
  const doesExternalFilterPass = (node: IRowNode<PullRequest>) =>
    node.data !== undefined && hasFlags(flagsByNumber.get(node.data.number));

  // Changing the context does not refresh the grid. The filter and the sort re-run
  // because the filter callbacks above are new functions on each render. The Flags
  // cells are redrawn here, because their value comes from the context.
  const previousFlags = useRef(flagsByNumber);
  useEffect(() => {
    if (previousFlags.current === flagsByNumber) return;
    previousFlags.current = flagsByNumber;
    const api = gridRef.current?.api;
    if (!api) return;
    api.refreshCells({ columns: ["flags"], force: true, suppressFlash: true });
  }, [flagsByNumber]);

  const previous = useRef({ rows, count: visibleCount, criteria: readyCriteria });

  useEffect(() => {
    const before = previous.current;
    previous.current = { rows, count: visibleCount, criteria: readyCriteria };
    if (before.rows !== rows || rows.length === 0) return;
    if (before.criteria !== readyCriteria) onVisibleCountChange?.(visibleCount, readyCount);
    else if (before.count !== visibleCount) onVisibleCountChange?.(visibleCount);
  }, [rows, visibleCount, readyCriteria, readyCount, onVisibleCountChange]);

  return (
    <AgGridProvider modules={modules}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex flex-wrap items-end gap-3">
          <AttentionToggle
            view={view}
            onChange={setView}
            attentionCount={attentionCount}
            allCount={rows.length}
          />
          <ReadyCriteriaControl
            criteria={readyCriteria}
            onChange={setReadyCriteria}
            readyCount={readyCount}
          />
          {viewerControl}
        </div>
        {actions}
      </div>
      {view === "attention" && rows.length > 0 && attentionCount === 0 && (
        <p>Nothing needs attention</p>
      )}
      {/* The grid fills its parent, so the parent needs a fixed height. */}
      <div ref={wrapperRef} className="grid-scroll-area" style={{ height: 600 }}>
        <div
          aria-hidden="true"
          className="grid-scroll-fade"
          data-visible={canScrollRight}
          style={{ right: DETAILS_COLUMN_WIDTH + GRID_BORDER_WIDTH }}
        />
        <AgGridReact<PullRequest>
          ref={gridRef}
          onCellKeyDown={openOnActivationKey}
          onBodyScroll={updateScrollHint}
          onGridSizeChanged={updateScrollHint}
          onColumnResized={updateScrollHint}
          onFirstDataRendered={updateScrollHint}
          rowModelType="clientSide"  // default row model type, here for clarity
          rowData={rows}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          getRowId={getRowId}
          animateRows={!prefersReducedMotion}
          context={context}
          isExternalFilterPresent={isExternalFilterPresent}
          doesExternalFilterPass={doesExternalFilterPass}
          // Renders all 15 columns even when off screen. Tests need this
          // because jsdom has no layout.
          // may change this once more testing modalities are added
          suppressColumnVirtualisation
        />
        <GridScrollbar
          scrollLeft={scroll.left}
          maxScrollLeft={scroll.max}
          onScroll={scrollGridTo}
          width={`calc(100% - ${DETAILS_COLUMN_WIDTH + 2 * GRID_BORDER_WIDTH}px)`}
        />
      </div>
      <DetailsPanel pr={selectedPr} flagsByNumber={flagsByNumber} onClose={closeDetails} />
    </AgGridProvider>
  );
}
