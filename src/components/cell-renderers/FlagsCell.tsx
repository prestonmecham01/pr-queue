"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { Flag } from "@/data/get-flags";
import type { PullRequest } from "@/data/pull-request";

import { formatFlags } from "./formatters";
import { LabelPill } from "./LabelsCell";
import { EMPTY, FLAG_DISPLAYS } from "./lookups";

export function FlagsCell({ value }: CustomCellRendererProps<PullRequest, Flag[]>) {
  if (!value) return null;
  if (value.length === 0) return EMPTY;

  return (
    <>
      <span aria-hidden="true" className="block truncate space-x-1">
        {value.map(({ type }) => (
          <LabelPill key={type} name={FLAG_DISPLAYS[type].label} color={FLAG_DISPLAYS[type].color} />
        ))}
      </span>
      <span className="sr-only">{formatFlags(value)}</span>
    </>
  );
}
