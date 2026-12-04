"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { formatReviewDecision } from "./formatters";

export function ReviewDecisionCell({ data }: CustomCellRendererProps<PullRequest>) {
  return data ? formatReviewDecision(data.reviewDecision) : null;
}
