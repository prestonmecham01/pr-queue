// Browser setup: intercepts fetch calls in the app through the service
// worker in public/mockServiceWorker.js. Loaded only in Demo Mode.
import { setupWorker } from "msw/browser";

import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);
