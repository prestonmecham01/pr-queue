// Browser setup: intercepts fetch calls in the app through the service
// worker in public/mockServiceWorker.js. Loaded only in Demo Mode.
import { setupWorker } from "msw/browser";
import type { RawPr } from "@/data/github-types";
import { createHandlers } from "./handlers";

let cache: Promise<RawPr[]> | undefined;

const loadSnapshot = () =>
  (cache ??= fetch("/demo/pull-requests.json")
    .then((response) => {
      if (!response.ok) throw new Error(`Demo data failed to load: HTTP ${response.status}`);
      return response.json() as Promise<RawPr[]>;
    })
    .catch((error: unknown) => {
      cache = undefined;
      throw error;
    }));

export const worker = setupWorker(...createHandlers(loadSnapshot));
