"use client";
import { useCallback, useState, useSyncExternalStore } from "react";

import { PullRequestGrid } from "@/components/PullRequestGrid";
import { createSourceController, type SourceState } from "@/data/source-controller";

import { LandingNote } from "./landing-note";

const BUTTON = "rounded border px-4 py-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

// Highest priority first. "Showing" comes from the grid's toggle, so it
// replaces the "Loaded" message once the visible count changes.
function statusMessage(
  { loading, error, rows, loadedLabel }: SourceState,
  showing: string,
): string {
  if (loading) return "Loading pull requests";
  if (error) return error;
  if (showing) return showing;
  if (loadedLabel) return `Loaded ${rows.length} pull requests from ${loadedLabel}`;

  return "";
}

export default function PullRequestsLoader() {
  const [controller] = useState(() => createSourceController());
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  const { rows, loading, progress, canLoadDemo, now, viewerLogin } = state;
  // Known gap: this is never cleared. If a second load can happen (live repo
  // loading), the old "Showing N PRs" text would hide the new "Loaded" message.
  // Clear it when `rows` changes.  Need to update this once live loading is added in ticket #75
  const [showing, setShowing] = useState("");
  const announceCount = useCallback((n: number) => setShowing(`Showing ${n} PRs`), []);

  function loadDemo() {
    if (canLoadDemo) void controller.setSource({ kind: "demo" });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={`${BUTTON} border-foreground bg-foreground text-background`}
          aria-disabled={!canLoadDemo}
          onClick={loadDemo}
        >
          Try with demo data
        </button>
        <button type="button" className={BUTTON} aria-disabled="true" aria-describedby="own-repo-note">
          Use your own repo
        </button>
        <span id="own-repo-note" className="text-sm">Coming soon</span>
      </div>
      <LandingNote />
      <div className="flex flex-wrap items-center gap-3">
        {loading && (
          <span aria-hidden="true" className="size-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />
        )}
        <p role="status">{statusMessage(state, showing)}</p>
        {progress && progress.totalPages > 0 && (
          <label className="flex items-center gap-2">
            Loading page {progress.page} of {progress.totalPages}
            <progress value={progress.page} max={progress.totalPages} />
          </label>
        )}
      </div>
      <PullRequestGrid
        rows={rows}
        now={now}
        viewerLogin={viewerLogin}
        onVisibleCountChange={announceCount}
      />
    </>
  );
}
