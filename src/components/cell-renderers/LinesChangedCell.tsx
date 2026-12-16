"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { EmptyValue } from "./EmptyValue";
import { ADDITIONS_COLOR, DELETIONS_COLOR } from "./lookups";

export function LinesChangedCell({ data }: CustomCellRendererProps<PullRequest>) {
  if (!data)  return null;
  
  const { additions, deletions } = data;

  if (additions === 0 && deletions === 0) return <EmptyValue />;

  const spoken = [additions > 0 && `${additions} added`, deletions > 0 && `${deletions} removed`]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <span aria-hidden="true" className="inline-flex gap-1">
        {additions > 0 && <span style={{ color: ADDITIONS_COLOR }}>+{additions}</span>}
        {deletions > 0 && <span style={{ color: DELETIONS_COLOR }}>−{deletions}</span>}
      </span>
      <span className="sr-only">{spoken}</span>
    </>
  );
}
