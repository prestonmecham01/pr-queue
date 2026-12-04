import type { RawPr, RawPullRequestsPage } from "./github-types";
import { normalizePullRequest } from "./normalize-pull-request";
import type { PullRequest } from "./pull-request";
import { PULL_REQUESTS_QUERY } from "./pull-requests-query";

const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
const DEFAULT_PAGE_SIZE = 25;
const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

type PageVariables = {
  owner: string;
  name: string;
  first: number;
  after: string | null;
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPage(token: string, variables: PageVariables, requestTimeoutMs: number) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let res: Response;
    let text: string;

    try {
      res = await fetch(GITHUB_GRAPHQL_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query: PULL_REQUESTS_QUERY, variables }),
        signal: AbortSignal.timeout(requestTimeoutMs),
      });
      text = await res.text();  // Read as text first: a gateway error can be an HTML page, not JSON.
    } catch (error) {
      if (!(error instanceof Error) || error.name !== "TimeoutError") throw error;
      if (attempt === MAX_ATTEMPTS) {
        throw new Error(`GitHub API request timed out after ${MAX_ATTEMPTS} attempts`);
      }

      await wait(RETRY_DELAY_MS * attempt);
      continue;
    }

    if (res.status === 502 || res.status === 504) {
      if (attempt === MAX_ATTEMPTS) throw new Error(`GitHub API returned ${res.status} after ${MAX_ATTEMPTS} attempts`);
      
      await wait(RETRY_DELAY_MS * attempt);
      continue;
    }

    if (!res.ok) throw new Error(`GitHub API request failed with status ${res.status}`);
    
    let body: RawPullRequestsPage;
  
    try {
      body = JSON.parse(text) as RawPullRequestsPage;
    } catch {
      throw new Error(`GitHub API returned a response that is not JSON (status ${res.status})`);
    }

    if (body.errors?.length) throw new Error(`GitHub GraphQL error: ${body.errors.map((e) => e.message).join("; ")}`);
    if (!body.data) throw new Error("GitHub API response has no data");
  
    return body.data;
  }

  throw new Error("Unreachable");  // The loop always returns or throws. This line satisfies TypeScript.
}

export async function getPullRequests(
  options: { token: string; owner: string; name: string; pageSize?: number; requestTimeoutMs?: number },
  onProgress?: (progress: { page: number; totalPages: number }) => void,
): Promise<{ pullRequests: PullRequest[]; totalCount: number; viewerLogin: string }> {
  const { token, owner, name, pageSize = DEFAULT_PAGE_SIZE } = options;
  const { requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS } = options;

  // Keyed by PR number, so a PR that appears on two pages is kept once.
  // Map.set keeps the last copy (the newer one, since results are sorted by
  // updatedAt) in the position where it first appeared.
  const byNumber = new Map<number, RawPr>();
  let cursor: string | null = null;
  let hasNextPage = true;
  let page = 0;
  let totalCount = 0;
  let totalPages = 0;
  let viewerLogin = "";

  while (hasNextPage) {
    const variables = { owner, name, first: pageSize, after: cursor };
    const data = await fetchPage(token, variables, requestTimeoutMs);
    const { pullRequests } = data.repository;
    page++;

    if (page === 1) {
      totalCount = pullRequests.totalCount;
      totalPages = Math.ceil(totalCount / pageSize);
      viewerLogin = data.viewer.login;
    }

    for (const pr of pullRequests.nodes) {
      byNumber.set(pr.number, pr);
    }

    onProgress?.({ page, totalPages });

    hasNextPage = pullRequests.pageInfo.hasNextPage;
    cursor = pullRequests.pageInfo.endCursor;
  }

  return {
    pullRequests: [...byNumber.values()].map(normalizePullRequest),
    totalCount,
    viewerLogin,
  };
}
