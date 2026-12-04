"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { formatRelativeTime } from "./formatters";
import type { GridContext } from "./grid-context";

export function DateCell({ value, context }: CustomCellRendererProps<PullRequest, string | null, GridContext>) {
  const iso = value ?? null;
  const text = formatRelativeTime(iso, context.now);

  return iso === null ? text : <time dateTime={iso}>{text}</time>;
}
