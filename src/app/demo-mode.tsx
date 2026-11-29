"use client";

import dynamic from "next/dynamic";

// `ssr: false` keeps the MSW import out of the build-time server render.
// There, `msw/browser` resolves to nothing (its "node" export is null) and
// the build fails with "Module not found".
export const DemoMode = dynamic(() => import("./demo-mode-starter"), { ssr: false });
