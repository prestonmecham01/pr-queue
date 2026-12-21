"use client";

import { useEffect, useId, useRef, useState } from "react";

import type { ReadyToMergeCriteria } from "@/data/get-flags";

const CRITERIA: { key: keyof ReadyToMergeCriteria; label: string }[] = [
  { key: "requireApproved", label: "Approved" },
  { key: "requireCiPassing", label: "CI not failing" },
  { key: "requireNotDraft", label: "Not a draft" },
  { key: "requireNoChangeRequests", label: "No open change requests" },
];

type Props = {
  criteria: ReadyToMergeCriteria;
  onChange: (criteria: ReadyToMergeCriteria) => void;
  readyCount: number;
};

export function ReadyCriteriaControl({ criteria, onChange, readyCount }: Props) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const helpId = useId();
  const noneChecked = CRITERIA.every(({ key }) => !criteria[key]);

  useEffect(() => {
    if (!open) return;

    function closeWhenOutside({ target }: Event) {
      if (!containerRef.current?.contains(target as Node)) setOpen(false);
    }

    function closeOnEscape({ key }: KeyboardEvent) {
      if (key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }

    document.addEventListener("pointerdown", closeWhenOutside);
    document.addEventListener("focusin", closeWhenOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeWhenOutside);
      document.removeEventListener("focusin", closeWhenOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="md:relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex cursor-pointer items-center gap-2 rounded border border-gray-500 bg-gray-50 px-3 py-1 text-gray-900"
      >
        Merge Criteria
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className={`size-3 fill-none stroke-current stroke-2 ${open ? "rotate-180" : ""}`}
        >
          <path d="M2 4l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full left-0 z-10 mt-1 w-80 max-w-full space-y-3 rounded border border-gray-500 bg-white p-4 text-gray-900 shadow-lg md:max-w-none">
          <fieldset aria-describedby={helpId} className="space-y-2">
            <legend className="font-semibold">Ready to merge requires</legend>
            {CRITERIA.map(({ key, label }) => (
              <label key={key} className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4 cursor-pointer"
                  checked={criteria[key]}
                  onChange={({ target }) => onChange({ ...criteria, [key]: target.checked })}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <p className="font-semibold tabular-nums">Ready to merge: {readyCount}</p>
          <div id={helpId} className="space-y-2 text-sm">
            {noneChecked && (
              <p>No criteria are selected, so the Ready to Merge flag won&apos;t appear.</p>
            )}
            <p>
              Approval and change requests use GitHub&apos;s review decision, which can be empty on
              repositories without required reviews.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
