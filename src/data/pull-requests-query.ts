export const PULL_REQUESTS_QUERY = /* GraphQL */ `
  query($owner: String!, $name: String!, $first: Int!, $after: String, $baseRefName: String) {
    viewer {
      login
    }
    repository(owner: $owner, name: $name) {
      pullRequests(
        first: $first
        after: $after
        states: OPEN
        baseRefName: $baseRefName
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          number
          title
          url
          isDraft
          author {
            login
            url
          }
          createdAt
          updatedAt
          additions
          deletions
          reviewDecision
          labels(first: 100) {
            nodes {
              name
              color
            }
          }
          reviewRequests(first: 100) {
            nodes {
              requestedReviewer {
                __typename
                ... on Actor {
                  login
                }
                ... on TeamReviewRequestable {
                  name
                  slug
                }
              }
            }
          }
          reviews(last: 5) {
            nodes {
              state
              submittedAt
              author {
                login
              }
            }
          }
          comments(last: 5) {
            totalCount
            nodes {
              createdAt
            }
          }
          commits(last: 1) {
            nodes {
              commit {
                committedDate
                statusCheckRollup {
                  state
                }
              }
            }
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
    rateLimit {
      cost
      remaining
      resetAt
      limit
      nodeCount
    }
  }
`;
