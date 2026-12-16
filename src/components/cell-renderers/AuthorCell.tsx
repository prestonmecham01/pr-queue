"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { EmptyValue } from "./EmptyValue";

export function AuthorCell({ data }: CustomCellRendererProps<PullRequest>) {
  if (!data) return null;

  return data.author ?? <EmptyValue />;
}
