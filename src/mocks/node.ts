// Node setup: intercepts fetch calls in Vitest tests. No service worker needed.
import { setupServer } from "msw/node";
import { fixturePullRequests } from "./fixture";

import { createHandlers } from "./handlers";

export const server = setupServer(...createHandlers(async () => fixturePullRequests));