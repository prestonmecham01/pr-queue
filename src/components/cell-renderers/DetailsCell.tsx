"use client";
import { useId } from "react";
import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import type { GridContext } from "./grid-context";

export function DetailsCell({
  data,
  context,
}: CustomCellRendererProps<PullRequest, unknown, GridContext>) {
  const descriptionId = useId();
  if (!data) return null;

  return (
    <>
      <button
        type="button"
        aria-label={`Details for PR ${data.number}`}
        aria-haspopup="dialog"
        aria-describedby={descriptionId}
        className="w-full cursor-pointer rounded border border-(--ag-border-color) bg-gray-50 text-sm"
        onClick={() => context.openDetails(data.number)}
      >
        Details
      </button>
      <span id={descriptionId} className="sr-only">
        Opens a dialog with the details for this pull request. Press Enter or Space.
      </span>
    </>
  );
}
