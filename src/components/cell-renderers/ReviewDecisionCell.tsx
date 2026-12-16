"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { EmptyValue } from "./EmptyValue";
import { formatReviewDecision } from "./formatters";

export function ReviewDecisionCell({ data }: CustomCellRendererProps<PullRequest>) {
  if (!data) return null;
  if (data.reviewDecision === null) return <EmptyValue />;

  return formatReviewDecision(data.reviewDecision);
}
