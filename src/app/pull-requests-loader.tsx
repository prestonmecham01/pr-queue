"use client";
import { useCallback, useState, useSyncExternalStore } from "react";

import { PullRequestGrid } from "@/components/PullRequestGrid";
import { createSourceController, type SourceState } from "@/data/source-controller";
import { ViewerSelect } from "@/components/ViewerSelect";

import { DEMO_VIEWERS } from "./demo-viewers";
import { LandingNote } from "./landing-note";

const BUTTON = "cursor-pointer rounded border border-gray-500 bg-gray-50 text-gray-900 px-4 py-2 aria-disabled:cursor-not-allowed aria-disabled:bg-gray-300";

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

  return "0 pull requests loaded";
}

export default function PullRequestsLoader() {
  const [controller] = useState(() => createSourceController());
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  const { rows, loading, error, progress, source, canLoadDemo, now } = state;
  const [pickedViewer, setPickedViewer] = useState<string | null>(null);
  const viewerLogin = pickedViewer ?? state.viewerLogin;
  const showViewerSelect = source?.kind === "demo" && !loading && !error && rows.length > 0;
  // Known gap: this is never cleared. If a second load can happen (live repo
  // loading), the old "Showing N PRs" text would hide the new "Loaded" message.
  // Clear it when `rows` changes.  Need to update this once live loading is added in ticket #75
  const [showing, setShowing] = useState("");
  const announceCount = useCallback((n: number) => setShowing(`Showing ${n} PRs`), []);

  const message = statusMessage(state, showing);

  function loadDemo() {
    if (canLoadDemo) void controller.setSource({ kind: "demo" });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {loading && (
          <span aria-hidden="true" className="size-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />
        )}
        <p role="status" className={message === showing ? "sr-only" : undefined}>
          {message}
        </p>
        {message === showing && <p>{statusMessage(state, "")}</p>}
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
        viewerControl={
          showViewerSelect && (
            <ViewerSelect viewers={DEMO_VIEWERS} value={viewerLogin} onChange={setPickedViewer} />
          )
        }
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={BUTTON}
              aria-disabled={!canLoadDemo}
              onClick={loadDemo}
            >
              Try with demo data
            </button>
            <button type="button" className={BUTTON} aria-disabled="true">
              Use your own repo (Coming soon)
            </button>
          </div>
        }
      />
      {source?.kind === "demo" && !loading && !error && <LandingNote />}
    </>
  );
}
