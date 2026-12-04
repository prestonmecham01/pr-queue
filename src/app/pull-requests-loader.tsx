"use client";

import { useEffect, useState } from "react";

import { PullRequestGrid } from "@/components/PullRequestGrid";
import { getPullRequests } from "@/data/get-pull-requests";
import type { PullRequest } from "@/data/pull-request";
import { startMockWorker } from "@/mocks/start-demo-mode";

// Temporary: loads demo data on page load. Remove once the demo button exists.
async function loadDemoPullRequests(): Promise<PullRequest[]> {
  // Wait for the worker first, so the request never reaches real GitHub.
  await startMockWorker();

  const { pullRequests } = await getPullRequests({ token: "demo-token", owner: "rails", name: "rails" });

  return pullRequests;
}

export default function PullRequestsLoader() {
  const [rows, setRows] = useState<PullRequest[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>('');
  // Read the clock once, so relative times are measured from page load.
  const [now] = useState(() => new Date());

  useEffect(() => {
    loadDemoPullRequests()
      .then(setRows)
      .catch((error: unknown) => {
        setErrorMessage(error instanceof Error ? error.message : "Could not load pull requests");
      });
  }, []);

  return (
    <>
      {errorMessage && <p role="alert">{errorMessage}</p>}
      <PullRequestGrid rows={rows} now={now} />
    </>
  );
}
