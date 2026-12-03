const WORKER_TIMEOUT_MS = 10_000;

let workerStart: Promise<void> | undefined;

// Rejects if the promise has not settled in time.
function withTimeout(promise: Promise<void>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Demo data could not start. Try reloading the page.")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// Starts the MSW browser worker once. Later calls get the same Promise.
// The dynamic import puts MSW in a separate chunk.
export function startMockWorker(): Promise<void> {
  return (workerStart ??= withTimeout(
    import("./browser").then(async ({ worker }) => {
      // "bypass": requests with no handler (fonts, page assets) go to the network silently.
      await worker.start({ onUnhandledFrame: "bypass" });
    }),
    WORKER_TIMEOUT_MS,
  ));
}

// Starts mocking when the URL has ?demo.
// Temporary switch until the "Try Demo" button exists.
export async function startDemoMode(): Promise<void> {
  if (!new URLSearchParams(window.location.search).has("demo")) return;

  await startMockWorker();
}
