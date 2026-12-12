"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import type { Flag } from "@/data/get-flags";
import type { PullRequest } from "@/data/pull-request";

import { CiStatus } from "../cell-renderers/CiCell";
import { LabelPill } from "../cell-renderers/LabelsCell";
import { FLAG_DISPLAYS } from "../cell-renderers/lookups";
import {
  EMPTY_TEXT,
  formatDateTime,
  formatDecision,
  formatRequestedReviewer,
  formatReviewState,
  getShownReviews,
} from "./format";

type Props = {
  pr: PullRequest | null;
  flagsByNumber: Map<number, Flag[]>;
  onClose: () => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export function DetailsPanel({ pr, flagsByNumber, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  const [shown, setShown] = useState(pr);
  if (pr !== null && pr !== shown) setShown(pr);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pr !== null && !dialog.open) dialog.showModal();
    if (pr === null && dialog.open) dialog.close();
  }, [pr]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    function closeOnOutsideClick({ clientX, clientY }: MouseEvent) {
      if (!dialog) return;
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (clientX < left || clientX > right || clientY < top || clientY > bottom) dialog.close();
    }

    dialog.addEventListener("click", closeOnOutsideClick);
    return () => dialog.removeEventListener("click", closeOnOutsideClick);
  }, []);

  const flags = shown ? (flagsByNumber.get(shown.number) ?? []) : [];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={onClose}
      className="details-panel"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={headingId} className="text-lg font-semibold">
          {shown && `PR #${shown.number}`}
        </h2>
        <button type="button" className="cursor-pointer rounded border border-gray-500 bg-gray-50 px-3 py-1 text-gray-900" onClick={onClose}>
          Close
        </button>
      </div>
      {shown && (
        <div className="mt-4 space-y-6">
          <Section title="Title">
            <p className="break-words">{shown.title}</p>
            {shown.isDraft && <p>Draft</p>}
          </Section>

          <Section title="Why it's flagged">
            {flags.length === 0 ? (
              <p>{EMPTY_TEXT.flags}</p>
            ) : (
              <ul className="space-y-1">
                {flags.map(({ type, reason }) => (
                  <li key={type} className="flex flex-wrap items-center gap-2">
                    <LabelPill
                      name={FLAG_DISPLAYS[type].label}
                      color={FLAG_DISPLAYS[type].color}
                    />
                    {reason}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Review decision">
            <p>{formatDecision(shown.reviewDecision)}</p>
          </Section>

          <Section title="Requested reviewers">
            {shown.requestedReviewers.length === 0 ? (
              <p>{EMPTY_TEXT.requestedReviewers}</p>
            ) : (
              <ul className="list-disc pl-5">
                {shown.requestedReviewers.map((reviewer) => (
                  <li key={`${reviewer.kind}-${reviewer.name}`}>
                    {formatRequestedReviewer(reviewer)}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Reviews (latest 5 shown)">
            {shown.latestReviews.length === 0 ? (
              <p>{EMPTY_TEXT.reviews}</p>
            ) : (
              <ul className="list-disc pl-5">
                {getShownReviews(shown.latestReviews).map(({ author, state, submittedAt }, i) => (
                  <li key={i}>
                    <span className="block">
                      {author ?? "Deleted account"}, {formatReviewState(state)}
                    </span>
                    <span className="block">
                      {submittedAt ? (
                        <time dateTime={submittedAt}>{formatDateTime(submittedAt)}</time>
                      ) : (
                        "no date"
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="CI">
            <CiStatus ciState={shown.ciState} />
          </Section>

          <Section title="Labels">
            {shown.labels.length === 0 ? (
              <p>{EMPTY_TEXT.labels}</p>
            ) : (
              <ul className="flex flex-wrap gap-1">
                {shown.labels.map(({ name, color }) => (
                  <li key={name}>
                    <LabelPill name={name} color={`#${color}`} />
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Activity">
            <p>
              Created: <time dateTime={shown.createdAt}>{formatDateTime(shown.createdAt)}</time>
            </p>
            <p>
              Updated: <time dateTime={shown.updatedAt}>{formatDateTime(shown.updatedAt)}</time>
            </p>
            <p>Comments: {shown.commentCount}</p>
          </Section>
        </div>
      )}
    </dialog>
  );
}
