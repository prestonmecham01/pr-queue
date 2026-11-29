"use client";

import { useEffect } from "react";

import { startDemoMode } from "@/mocks/start-demo-mode";

// Renders nothing. Starts mocking in the browser if Demo Mode is on.
export default function DemoModeStarter() {
  useEffect(() => {
    void startDemoMode();
  }, []);

  return null;
}
