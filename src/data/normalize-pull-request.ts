import type { RawPr, RequestedReviewer as RawRequestedReviewer } from "./github-types";
import type { PullRequest, RequestedReviewer } from "./pull-request";

function isPresent<T>(value: T | null): value is T {
  return value !== null;
}

function toRequestedReviewer(reviewer: RawRequestedReviewer): RequestedReviewer {
  if (reviewer === null) {
    return { kind: "Unknown", name: "Unknown reviewer" };
  }

  switch (reviewer.__typename) {
    case "User":
    case "Bot":
    case "Mannequin":
      return { kind: "User", name: reviewer.login };
    case "Team":
      return { kind: "Team", name: reviewer.name };
    case "EnterpriseTeam":
      return { kind: "EnterpriseTeam", name: reviewer.name };
    default:
      return { kind: "Unknown", name: "Unknown reviewer" };
  }
}

export function normalizePullRequest({
  additions,
  author,
  comments,
  commits,
  createdAt,
  deletions,
  isDraft,
  labels,
  number,
  reviewDecision,
  reviewRequests,
  reviews,
  title,
  updatedAt,
  url,
}: RawPr): PullRequest {
  const lastCommit = commits.nodes[0]?.commit ?? null;

  return {
    additions,
    author: author?.login ?? null,
    ciState: lastCommit?.statusCheckRollup?.state ?? "NONE",
    commentCount: comments.totalCount,
    createdAt,
    deletions,
    isDraft,
    labels: (labels?.nodes ?? [])
      .filter(isPresent)
      .map(({ color, name }) => ({ color, name })),
    lastCommitDate: lastCommit?.committedDate ?? null,
    latestReviews: (reviews?.nodes ?? []).map(({ author, state, submittedAt }) => ({
      author: author?.login ?? null,
      state,
      submittedAt,
    })),
    number,
    recentCommentDates: comments.nodes.filter(isPresent).map(({ createdAt }) => createdAt),
    requestedReviewers: (reviewRequests?.nodes ?? [])
      .filter(isPresent)
      .map(({ requestedReviewer }) => toRequestedReviewer(requestedReviewer)),
    reviewDecision,
    title,
    updatedAt,
    url,
  };
}
