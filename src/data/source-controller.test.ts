import { describe, expect, it, vi } from "vitest";

import { gridRows } from "@/components/pull-request-rows.fixture";
import demoMetadata from "../../public/demo/metadata.json";

import { createSourceController } from "./source-controller";

const [first] = gridRows;

function result() {
  return { pullRequests: [first], totalCount: 1, viewerLogin: "user-a" };
}

function setup() {
  const dependencies = {
    load: vi.fn().mockResolvedValue(result()),
    startWorker: vi.fn().mockResolvedValue(undefined),
    stopWorker: vi.fn().mockResolvedValue(undefined),
  };
  return { ...dependencies, controller: createSourceController(dependencies) };
}

const live = { kind: "live", token: "test-token", owner: "example", name: "repo" } as const;

describe("source controller", () => {
  it("starts empty", () => {
    const { controller } = setup();

    expect(controller.getState()).toMatchObject({ rows: [], loading: false, source: null, canLoadDemo: true });
  });

  it("replaces the rows after a successful load", async () => {
    const { controller, startWorker } = setup();

    const done = controller.setSource({ kind: "demo" });
    expect(controller.getState()).toMatchObject({ loading: true, canLoadDemo: false });
    await done;

    expect(startWorker).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({
      rows: [first],
      loading: false,
      progress: null,
      error: null,
      source: { kind: "demo" },
      loadedLabel: "rails/rails (demo)",
      viewerLogin: "user-a",
      now: new Date(demoMetadata.capturedAt),
      canLoadDemo: false,
    });
  });

  it("keeps the rows empty, sets an error and allows a retry after a failed load", async () => {
    const { controller, load } = setup();
    load.mockRejectedValueOnce(new Error("boom"));

    await controller.setSource({ kind: "demo" });

    expect(controller.getState()).toMatchObject({
      rows: [],
      loading: false,
      error: "boom",
      source: null,
      canLoadDemo: true,
    });

    await controller.setSource({ kind: "demo" });
    expect(controller.getState()).toMatchObject({ rows: [first], error: null });
  });

  it("keeps the old rows when a later load fails", async () => {
    const { controller, load } = setup();
    await controller.setSource({ kind: "demo" });
    load.mockRejectedValueOnce(new Error("boom"));

    await controller.setSource({ kind: "demo" });

    expect(controller.getState()).toMatchObject({ rows: [first], loading: false, error: "boom" });
  });

  it("forwards progress while loading and clears it afterwards", async () => {
    const { controller, load } = setup();
    const seen: unknown[] = [];
    controller.subscribe(() => seen.push(controller.getState().progress));
    load.mockImplementation(async (_options, onProgress) => {
      onProgress({ page: 1, totalPages: 2 });
      return result();
    });

    await controller.setSource({ kind: "demo" });

    expect(seen).toContainEqual({ page: 1, totalPages: 2 });
    expect(controller.getState().progress).toBeNull();
  });

  it("ignores a second call while loading", async () => {
    const { controller, load } = setup();

    await Promise.all([controller.setSource({ kind: "demo" }), controller.setSource({ kind: "demo" })]);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it("stops the worker and reports that live loading is not implemented", async () => {
    const { controller, load, stopWorker } = setup();
    await controller.setSource({ kind: "demo" });
    load.mockClear();

    await controller.setSource(live);

    expect(stopWorker).toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({
      rows: [first],
      source: { kind: "demo" },
      loading: false,
      error: "Loading your own repo is not implemented yet",
    });
  });
});
