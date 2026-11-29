// Browser setup: intercepts fetch calls in the app through the service
// worker in public/mockServiceWorker.js. Loaded only in Demo Mode.
import { setupWorker } from "msw/browser";
import type { RawPr } from "@/data/github-types";
import { createHandlers } from "./handlers";

let cache: Promise<RawPr[]> | undefined;

const loadSnapshot = () =>
  (cache ??= fetch("/demo/pull-requests.json").then((r) => r.json()));

export const worker = setupWorker(...createHandlers(loadSnapshot));
