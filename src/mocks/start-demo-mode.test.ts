import { afterEach, describe, expect, it, vi } from "vitest";

import { startMockWorker } from "./start-demo-mode";

// A worker whose start() never settles.
vi.mock("./browser", () => ({
  worker: { start: () => new Promise(() => {}) },
}));

afterEach(() => vi.useRealTimers());

describe("startMockWorker", () => {
  it("rejects when the worker has not started after 10 seconds", async () => {
    vi.useFakeTimers();

    // Attach the expectation before moving the clock, so the rejection is handled.
    const result = expect(startMockWorker()).rejects.toThrow("Demo data could not start");
    await vi.advanceTimersByTimeAsync(10_000);

    await result;
  });
});
