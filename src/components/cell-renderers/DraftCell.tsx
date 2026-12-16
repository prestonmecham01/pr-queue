"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { EmptyValue } from "./EmptyValue";
import { formatDraft } from "./formatters";

export function DraftCell({ data }: CustomCellRendererProps<PullRequest>) {
  if (!data) return null;

  return data.isDraft ? formatDraft(data.isDraft) : <EmptyValue />;
}
