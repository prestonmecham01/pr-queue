// MSW request handlers, shared by the browser worker (Demo Mode in the app)
// and the Node server (Vitest).
import { graphql } from "msw/graphql";
import { HttpResponse } from "msw/http";

import type { RawPr } from "@/data/github-types";

const github = graphql.link("https://api.github.com/graphql");

type PullRequestsVariables = {
  first: number;
  after?: string | null;
};

export const createHandlers = (loadPullRequests: () => Promise<RawPr[]>) => {
  return  [
    // The app's query has no operation name, so `.query("Name")` can't match it.
    // `.operation()` matches every operation sent to this endpoint.
    github.operation<never, PullRequestsVariables>(async ({ variables }) => {
      // Cursor = index where the next page starts, as a string ("2").
      // Clients treat cursors as opaque, so any format works.
      const prs = await loadPullRequests();
      const start = variables.after ? Number(variables.after) : 0;
      const end = start + variables.first;
      const nodes = prs.slice(start, end);  
  
      return HttpResponse.json({
        data: {
          repository: {
            pullRequests: {
              totalCount: prs.length,
              nodes,
              pageInfo: {
                hasNextPage: end < prs.length,
                endCursor: nodes.length > 0 ? String(start + nodes.length) : null,
                hasPreviousPage: start > 0,
                startCursor: nodes.length > 0 ? String(start + 1) : null,
              },
            },
          },
          // Fake values in the same shape GitHub returns.
          rateLimit: {
            cost: 1,
            remaining: 4999,
            resetAt: "2026-01-01T00:00:00Z",
            limit: 5000,
            nodeCount: nodes.length,
          },
        },
      });
    }),
  ];
} 
