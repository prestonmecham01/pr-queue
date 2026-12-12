"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { Flag } from "@/data/get-flags";
import type { PullRequest } from "@/data/pull-request";

import { PillSummary } from "./LabelsCell";
import { EMPTY, FLAG_DISPLAYS } from "./lookups";

export function FlagsCell({ value }: CustomCellRendererProps<PullRequest, Flag[]>) {
  if (!value) return null;
  if (value.length === 0) return EMPTY;

  const items = value.map(({ type }) => ({
    name: FLAG_DISPLAYS[type].label,
    color: FLAG_DISPLAYS[type].color,
  }));

  return <PillSummary items={items} />;
}
