"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { CustomCellRendererProps } from "ag-grid-react";

import type { PullRequest } from "@/data/pull-request";

import { countVisiblePills } from "./count-visible-pills";
import { EmptyValue } from "./EmptyValue";

const PILL_TEXT_COLOR = "#181D1F";
const BORDER = "1px solid var(--ag-border-color, #d1d2d2)";

export function LabelPill({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="inline-flex min-w-12 items-center gap-1.5 rounded-full bg-white px-2 text-xs leading-5"
      style={{ border: BORDER, color: PILL_TEXT_COLOR }}
    >
      <span
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: color, border: BORDER }}
      />
      <span className="truncate">{name}</span>
    </span>
  );
}


export function PillSummary({ items }: { items: { name: string; color: string }[] }) {
  const rowRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [fitting, setFitting] = useState(1);
  const names = items.map(({ name }) => name).join(", ");

  useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return;

    const update = () => {
      const containerWidth = row.getBoundingClientRect().width;
      if (containerWidth === 0) return;

      const widths = [...measure.children].map((child) => child.getBoundingClientRect().width);
      const pillCount = (widths.length + 1) / 2;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const countWidth = (hidden: number) => widths[pillCount + hidden - 1];

      setFitting(countVisiblePills(widths.slice(0, pillCount), gap, countWidth, containerWidth));
    };

    // This runs before the browser paints, so the first frame is already right.
    update();
    // flushSync applies the new count before the next paint, so "+N" is not
    // pushed out of the cell for a frame while a column is dragged.
    const observer = new ResizeObserver(() => flushSync(update));
    observer.observe(row);

    return () => observer.disconnect();
  }, [names]);

  if (items.length === 0) return null;

  const shown = items.slice(0, fitting);
  const hiddenCount = items.length - shown.length;

  return (
    <>
      <span
        ref={rowRef}
        aria-hidden="true"
        className="relative flex h-full w-full items-center gap-1 overflow-hidden"
      >
        {shown.map(({ name, color }) => (
          <LabelPill key={name} name={name} color={color} />
        ))}
        {hiddenCount > 0 && (
          <span data-count className="shrink-0 text-xs">
            +{hiddenCount}
          </span>
        )}
        {/* An invisible copy at natural width, so hidden pills can be measured. */}
        <span ref={measureRef} data-measure className="invisible absolute flex w-max">
          {items.map(({ name, color }) => (
            <LabelPill key={name} name={name} color={color} />
          ))}
          {items.slice(1).map(({ name }, index) => (
            <span key={name} className="text-xs">
              +{index + 1}
            </span>
          ))}
        </span>
      </span>
      <span className="sr-only">{names}</span>
    </>
  );
}

export function LabelsCell({ data }: CustomCellRendererProps<PullRequest>) {
  if (!data) return null;
  if (data.labels.length === 0) return <EmptyValue />;

  const items = data.labels.map(({ name, color }) => ({ name, color: `#${color}` }));

  return <PillSummary items={items} />;
}
