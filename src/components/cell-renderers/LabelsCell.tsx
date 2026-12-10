"use client";

import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { EMPTY } from "./lookups";

const PILL_TEXT_COLOR = "#181D1F";
const BORDER = "1px solid var(--ag-border-color, #d1d2d2)";

export function LabelPill({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full bg-white px-2 text-xs leading-5"
      style={{ border: BORDER, color: PILL_TEXT_COLOR }}
    >
      <span
        className="size-2.5 rounded-full"
        style={{ backgroundColor: color, border: BORDER }}
      />
      {name}
    </span>
  );
}

export function LabelsCell({ data }: CustomCellRendererProps<PullRequest>) {
  if (!data) return null;
  if (data.labels.length === 0) return EMPTY;

  return (
    <>
      <span aria-hidden="true" className="flex h-full items-center gap-1">
        {data.labels.map(({ name, color }) => (
          <LabelPill key={name} name={name} color={`#${color}`} />
        ))}
      </span>
      <span className="sr-only">{data.labels.map(({ name }) => name).join(", ")}</span>
    </>
  );
}
