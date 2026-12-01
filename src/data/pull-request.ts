export type ReviewState = "APPROVED" | "CHANGES_REQUESTED" | "COMMENTED" | "DISMISSED" | "PENDING";
export type CiState = "ERROR" | "EXPECTED" | "FAILURE" | "PENDING" | "SUCCESS" | "NONE";

export type RequestedReviewer = {
  kind: "User" | "Team" | "EnterpriseTeam" | "Unknown";
  name: string;
};

export type PullRequest = {
  number: number;
  title: string;
  url: string;
  isDraft: boolean;
  author: string | null; // null for deleted accounts
  createdAt: string; 
  updatedAt: string;
  additions: number;
  deletions: number;
  reviewDecision: "APPROVED" | "CHANGES_REQUESTED" | "REVIEW_REQUIRED" | null;
  labels: { name: string; color: string }[];
  requestedReviewers: RequestedReviewer[]; 
  latestReviews: { state: ReviewState; submittedAt: string | null; author: string | null }[];
  commentCount: number;
  recentCommentDates: string[];
  lastCommitDate: string | null;
  ciState: CiState; // "NONE" when there is no status rollup
};
