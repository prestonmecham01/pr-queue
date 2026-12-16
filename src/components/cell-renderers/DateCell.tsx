"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { EmptyValue } from "./EmptyValue";
import { formatRelativeTime } from "./formatters";
import type { GridContext } from "./grid-context";

export function DateCell({ value, context }: CustomCellRendererProps<PullRequest, string | null, GridContext>) {
  const iso = value ?? null;
  if (iso === null) return <EmptyValue />;

  return <time dateTime={iso}>{formatRelativeTime(iso, context.now)}</time>;
}
