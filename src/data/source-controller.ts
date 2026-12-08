import { startDemoWorker, stopDemoWorker } from "@/mocks/demo-worker";

import demoMetadata from "../../public/demo/metadata.json";
import { getPullRequests } from "./get-pull-requests";
import type { PullRequest } from "./pull-request";

export type Source =
  | { kind: "demo" }
  | { kind: "live"; token: string; owner: string; name: string };

export type SourceState = {
  rows: PullRequest[];
  loading: boolean;
  progress: { page: number; totalPages: number } | null;
  error: string | null;
  source: Source | null;
  loadedLabel: string | null;
  canLoadDemo: boolean;
  viewerLogin: string;
  now: Date;
};

const DEMO_REPO = { owner: "rails", name: "rails" };
const DEMO_TOKEN = "demo-token";

const defaultDependencies = {
  load: getPullRequests,
  startWorker: startDemoWorker,
  stopWorker: stopDemoWorker,
};

export const initialState: SourceState = {
  rows: [],
  loading: false,
  progress: null,
  error: null,
  source: null,
  loadedLabel: null,
  canLoadDemo: true,
  viewerLogin: "",
  now: new Date(),
};

export function createSourceController(dependencies = defaultDependencies) {
  const { load, startWorker, stopWorker } = dependencies;
  let state = initialState;
  const listeners = new Set<() => void>();

  function update(changes: Partial<SourceState>) {
    const next = { ...state, ...changes };
    state = { ...next, canLoadDemo: !next.loading && next.source?.kind !== "demo" };
    listeners.forEach((listener) => listener());
  }

  async function loadFrom(source: Source) {
    if (source.kind !== "demo") {
      await stopWorker();
      throw new Error("Loading your own repo is not implemented yet");
    }

    await startWorker();
    const { pullRequests, viewerLogin } = await load({ token: DEMO_TOKEN, ...DEMO_REPO }, (progress) =>
      update({ progress }),
    );
  
    return {
      rows: pullRequests,
      viewerLogin,
      now: new Date(demoMetadata.capturedAt),
      loadedLabel: `${DEMO_REPO.owner}/${DEMO_REPO.name} (demo)`,
    };
  }

  async function setSource(source: Source): Promise<void> {
    if (state.loading) return;

    update({ loading: true, error: null });

    try {
      const loaded = await loadFrom(source);
      update({ ...loaded, source });
    } catch (error) {
      update({ error: error instanceof Error ? error.message : "Could not load pull requests" });
    } finally {
      update({ loading: false, progress: null });
    }
  }

  return {
    setSource,
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}
