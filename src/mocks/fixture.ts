// Small fixture for unit tests. Demo Mode in the browser uses the real
// anonymized snapshot in public/demo/pull-requests.json instead.
// Each node has the same fields that scripts/fetch-demo-data.mjs asks for.
// All names and URLs are made up.
import type { RawPr } from "../data/github-types";

export const fixturePullRequests = [
  {
    number: 105,
    title: "Add retry to the sync job",
    url: "https://github.com/example/repo/pull/105",
    isDraft: false,
    author: { login: "user-a", url: "https://github.com/user-a" },
    createdAt: "2026-11-20T09:00:00Z",
    updatedAt: "2026-11-27T15:30:00Z",
    additions: 120,
    deletions: 14,
    reviewDecision: "REVIEW_REQUIRED",
    labels: { nodes: [{ name: "enhancement", color: "a2eeef" }] },
    reviewRequests: { nodes: [{ requestedReviewer: {  __typename: "User", login: "user-b" } }] },
    reviews: { nodes: [] },
    comments: { totalCount: 1, nodes: [{ createdAt: "2026-11-21T10:00:00Z" }] },
    commits: {
      nodes: [
        {
          commit: {
            committedDate: "2026-11-27T15:00:00Z",
            statusCheckRollup: { state: "SUCCESS" },
          },
        },
      ],
    },
  },
  {
    // Draft PR.
    number: 104,
    title: "WIP: new settings page",
    url: "https://github.com/example/repo/pull/104",
    isDraft: true,
    author: { login: "user-b", url: "https://github.com/user-b" },
    createdAt: "2026-11-18T12:00:00Z",
    updatedAt: "2026-11-26T08:00:00Z",
    additions: 640,
    deletions: 80,
    reviewDecision: null,
    labels: { nodes: [] },
    reviewRequests: { nodes: [] },
    reviews: { nodes: [] },
    comments: { totalCount: 0, nodes: [] },
    commits: {
      nodes: [
        {
          commit: {
            committedDate: "2026-11-26T07:50:00Z",
            statusCheckRollup: { state: "FAILURE" },
          },
        },
      ],
    },
  },
  {
    // No CI configured: statusCheckRollup is null.
    number: 103,
    title: "Fix typo in README",
    url: "https://github.com/example/repo/pull/103",
    isDraft: false,
    author: { login: "user-c", url: "https://github.com/user-c" },
    createdAt: "2026-11-15T16:00:00Z",
    updatedAt: "2026-11-25T11:00:00Z",
    additions: 1,
    deletions: 1,
    reviewDecision: "APPROVED",
    labels: { nodes: [{ name: "docs", color: "0075ca" }] },
    reviewRequests: { nodes: [] },
    reviews: {
      nodes: [
        {
          state: "APPROVED",
          submittedAt: "2026-11-25T11:00:00Z",
          author: { login: "user-a" },
        },
      ],
    },
    comments: { totalCount: 0, nodes: [] },
    commits: {
      nodes: [
        {
          commit: {
            committedDate: "2026-11-15T15:55:00Z",
            statusCheckRollup: null,
          },
        },
      ],
    },
  },
  {
    // Deleted account: author is null.
    number: 102,
    title: "Update dependency versions",
    url: "https://github.com/example/repo/pull/102",
    isDraft: false,
    author: null,
    createdAt: "2026-10-30T10:00:00Z",
    updatedAt: "2026-11-10T09:00:00Z",
    additions: 30,
    deletions: 28,
    reviewDecision: "CHANGES_REQUESTED",
    labels: { nodes: [] },
    reviewRequests: { nodes: [{ requestedReviewer: { __typename: "Team", name: "core-team", slug: "" } }] },
    reviews: {
      nodes: [
        {
          state: "CHANGES_REQUESTED",
          submittedAt: "2026-11-02T14:00:00Z",
          author: { login: "user-b" },
        },
      ],
    },
    comments: { totalCount: 2, nodes: [{ createdAt: "2026-11-02T14:05:00Z" }, { createdAt: "2026-11-10T09:00:00Z" }] },
    commits: {
      nodes: [
        {
          commit: {
            committedDate: "2026-10-30T09:50:00Z",
            statusCheckRollup: { state: "PENDING" },
          },
        },
      ],
    },
  },
  {
    number: 101,
    title: "Remove unused helper",
    url: "https://github.com/example/repo/pull/101",
    isDraft: false,
    author: { login: "user-a", url: "https://github.com/user-a" },
    createdAt: "2026-10-01T08:00:00Z",
    updatedAt: "2026-10-05T08:00:00Z",
    additions: 0,
    deletions: 45,
    reviewDecision: "REVIEW_REQUIRED",
    labels: { nodes: [] },
    reviewRequests: { nodes: [] },
    reviews: { nodes: [] },
    comments: { totalCount: 0, nodes: [] },
    commits: {
      nodes: [
        {
          commit: {
            committedDate: "2026-10-01T07:55:00Z",
            statusCheckRollup: { state: "SUCCESS" },
          },
        },
      ],
    },
  },
] satisfies RawPr[];
