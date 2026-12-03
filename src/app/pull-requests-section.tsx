"use client";

import dynamic from "next/dynamic";

// `ssr: false` for the same reason as demo-mode.tsx: the loader imports MSW,
// and `msw/browser` breaks the build-time server render.
export const PullRequestsSection = dynamic(() => import("./pull-requests-loader"), { ssr: false });
