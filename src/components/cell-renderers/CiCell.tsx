"use client";

import type { CustomCellRendererProps } from "ag-grid-react";
import type { ReactNode } from "react";

import type { CiState, PullRequest } from "@/data/pull-request";

import { formatCiState } from "./formatters";
import { CI_STATES, type CiIcon } from "./lookups";

// Shapes drawn in a 16 by 16 box. `currentColor` takes the text color.
const ICON_SHAPES: Record<CiIcon, ReactNode> = {
  check: <path d="M3 8.5l3.5 3.5L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" />,
  x: <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2" />,
  dot: <circle cx="8" cy="8" r="4" fill="currentColor" />,
  circle: <circle cx="8" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" />,
};

export function CiStatus({ ciState }: { ciState: CiState }) {
  const { color, icon } = CI_STATES[ciState];

  return (
    <span className="inline-flex items-center gap-1.5" style={{ color }}>
      {icon && (
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
          {ICON_SHAPES[icon]}
        </svg>
      )}
      {formatCiState(ciState)}
    </span>
  );
}

export function CiCell({ data }: CustomCellRendererProps<PullRequest>) {
  if (!data) return null;

  return <CiStatus ciState={data.ciState} />;
}
