// Browser setup: intercepts fetch calls in the app through the service
// worker in public/mockServiceWorker.js. Loaded only in Demo Mode.
import { setupWorker } from "msw/browser";
import type { RawPr } from "@/data/github-types";
import { createHandlers } from "./handlers";

let cache: Promise<RawPr[]> | undefined;

// Downloads the snapshot on the first request, then reuses the same Promise.
// A failed download stays cached until the page reloads.
const loadSnapshot = () =>
  (cache ??= fetch("/demo/pull-requests.json").then((response) => {
    if (!response.ok) throw new Error(`Demo data failed to load: HTTP ${response.status}`);
    return response.json() as Promise<RawPr[]>;
  }));

export const worker = setupWorker(...createHandlers(loadSnapshot));
