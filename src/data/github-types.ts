type ReviewState = "APPROVED" | "CHANGES_REQUESTED" | "COMMENTED" | "DISMISSED" | "PENDING";
type CiState = "ERROR" | "EXPECTED" | "FAILURE" | "PENDING" | "SUCCESS";

export type RequestedReviewer =  
  | { __typename: "User" | "Bot" | "Mannequin"; login: string }
  | { __typename: "Team" | "EnterpriseTeam"; name: string; slug: string }
  | null;
  
export type ReviewAuthor = { login: string } | null;

export type RawPr = {
  number: number;
  title: string;
  url: string;
  isDraft: boolean;
  author: { login: string; url: string } | null;
  createdAt: string;
  updatedAt: string;
  additions: number;
  deletions: number;
  reviewDecision: "APPROVED" | "CHANGES_REQUESTED" | "REVIEW_REQUIRED" | null;
  labels: { nodes: ({ name: string; color: string } | null)[] } | null;
  reviewRequests: { nodes: ({ requestedReviewer: RequestedReviewer } | null)[] } | null;
  reviews: {
    nodes: { state: ReviewState; submittedAt: string | null; author: ReviewAuthor }[]
  } | null;
  comments: { totalCount: number; nodes: ({ createdAt: string } | null)[] };
  commits: {
    nodes: ({ commit: { committedDate: string; statusCheckRollup: { state: CiState } | null } } | null)[];
  };
};

export type RawPullRequestsPage = {
  data?: {
    viewer: { login: string };
    repository: {
      pullRequests: {
        totalCount: number;
        nodes: RawPr[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
      };
    };
  } | null;
  errors?: { message: string }[];
};
