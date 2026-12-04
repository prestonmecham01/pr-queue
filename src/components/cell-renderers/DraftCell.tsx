"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { formatDraft } from "./formatters";

export function DraftCell({ data }: CustomCellRendererProps<PullRequest>) {
  return data ? formatDraft(data.isDraft) : null;
}
