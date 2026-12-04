const WORKER_TIMEOUT_MS = 10_000;

let running = false;
let pendingStart: Promise<void> | undefined;

function withTimeout(promise: Promise<void>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Demo data could not start. Try reloading the page.")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function start(): Promise<void> {
  const { worker } = await import("./browser");
  // "warn": a request with no  prints a console warning, then goes to the network.
  await worker.start({ onUnhandledFrame: "warn" });
  running = true;
}

export function startDemoWorker(): Promise<void> {
  if (running) return Promise.resolve();

  pendingStart ??= start().finally(() => {
    pendingStart = undefined;
  });

  return withTimeout(pendingStart, WORKER_TIMEOUT_MS);
}

export async function stopDemoWorker(): Promise<void> {
  if (pendingStart) await withTimeout(pendingStart.catch(() => {}), WORKER_TIMEOUT_MS);
  if (!running) return;

  const { worker } = await import("./browser");
  await worker.stop();
  running = false;
}
