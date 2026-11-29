// Node setup: intercepts fetch calls in Vitest tests. No service worker needed.
import { setupServer } from "msw/node";

import { handlers } from "./handlers";

export const server = setupServer(...handlers);
