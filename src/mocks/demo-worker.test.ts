import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const worker = { start: vi.fn(), stop: vi.fn() };
vi.mock("./browser", () => ({ worker }));

// demo-worker keeps its state in module variables, so each test loads a fresh copy.
async function loadDemoWorker() {
  vi.resetModules();
  return import("./demo-worker");
}

beforeEach(() => {
  worker.start.mockReset().mockResolvedValue(undefined);
  worker.stop.mockReset().mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

describe("demo worker", () => {
  it("starts once, even when asked twice", async () => {
    const { startDemoWorker } = await loadDemoWorker();

    await Promise.all([startDemoWorker(), startDemoWorker()]);
    await startDemoWorker();

    expect(worker.start).toHaveBeenCalledTimes(1);
    expect(worker.start).toHaveBeenCalledWith({ onUnhandledFrame: "warn" });
  });

  it("stops only when running", async () => {
    const { startDemoWorker, stopDemoWorker } = await loadDemoWorker();

    await stopDemoWorker();
    expect(worker.stop).not.toHaveBeenCalled();

    await startDemoWorker();
    await stopDemoWorker();
    await stopDemoWorker();
    expect(worker.stop).toHaveBeenCalledTimes(1);
  });

  it("starts again after a stop", async () => {
    const { startDemoWorker, stopDemoWorker } = await loadDemoWorker();

    await startDemoWorker();
    await stopDemoWorker();
    await startDemoWorker();

    expect(worker.start).toHaveBeenCalledTimes(2);
  });

  it("can try again after a failed start", async () => {
    const { startDemoWorker } = await loadDemoWorker();
    worker.start.mockRejectedValueOnce(new Error("registration failed"));

    await expect(startDemoWorker()).rejects.toThrow("registration failed");
    await startDemoWorker();

    expect(worker.start).toHaveBeenCalledTimes(2);
  });

  it("stops a worker that finishes starting after its start timed out", async () => {
    const { startDemoWorker, stopDemoWorker } = await loadDemoWorker();
    let finishStart: () => void = () => {};
    worker.start.mockReturnValue(new Promise<void>((resolve) => (finishStart = resolve)));
    vi.useFakeTimers();

    const start = expect(startDemoWorker()).rejects.toThrow("Demo data could not start");
    await vi.advanceTimersByTimeAsync(10_000);
    await start;

    const stop = stopDemoWorker();
    finishStart();
    await stop;

    expect(worker.stop).toHaveBeenCalledTimes(1);
  });

  it("rejects when the worker has not started after 10 seconds", async () => {
    const { startDemoWorker } = await loadDemoWorker();
    worker.start.mockReturnValue(new Promise(() => {}));
    vi.useFakeTimers();

    // Attach the expectation before moving the clock, so the rejection is handled.
    const result = expect(startDemoWorker()).rejects.toThrow("Demo data could not start");
    await vi.advanceTimersByTimeAsync(10_000);

    await result;
  });
});
