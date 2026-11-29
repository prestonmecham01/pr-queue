// Starts the MSW browser worker when the URL has ?demo.
// The dynamic import puts MSW in a separate chunk, so real mode never
// downloads it. Temporary switch until the "Try Demo" button exists.
export async function startDemoMode(): Promise<void> {
  if (!new URLSearchParams(window.location.search).has("demo")) return;

  const { worker } = await import("./browser");
  // "bypass": requests with no handler (fonts, page assets) go to the network silently.
  await worker.start({ onUnhandledFrame: "bypass" });
}
