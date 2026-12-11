# 0007. Last-updated for inactive

**Date:** 2026-12-10
**Status:** Accepted

## Headline
The Inactive flag is measured from a PR's last-updated time (`updatedAt`), not from how long it has been open.

## Decision
A PR is flagged Inactive when it has had no update for `FLAG_CONFIG.inactiveDays` or more whole days. The default is 9, a placeholder kept in one config. The pill reads "Inactive 9d+" and the full reason reads "No activity for N days". It uses the same field the Updated column shows.

## Why
- Open-age varies widely between repositories, and it falsely flags long-running branches and drafts. A PR opened 400 days ago with a comment yesterday is old but active.
- The flag answers "is anyone touching this?", and last-updated answers that directly.
- `updatedAt` is already in the data, so it adds no query fields.

## Alternatives rejected
- Last human activity (non-bot comments, reviews and commits): preferred in principle, but the captured data cannot tell bots apart. Even with author types added, a fixed window cannot guarantee finding the latest human event, because the newest 20 items could all be bot-generated, so it would need open-ended paging per PR. The measured effect on the demo data was small. Not justified for this project's scope.
- Open-age (`createdAt`): the reasons above.
- Last human activity (non-bot comments, reviews and commits): preferred in principle, but the captured data cannot tell bots apart. Measured effect on the demo data was small. Building it needs query, type, normalizer, capture, pseudonymizer, MSW and test changes, and likely a smaller page size. Not justified for this project's scope.
- A date-range filter on Updated, instead of or alongside the flag: not built. The external threshold input planned for Sprint 4 lets users change the inactive-day threshold, which covers the same need.

## Evidence
Read-only check of the demo data (1,269 PRs, `now` = the capture date):
- Inactive under the `updatedAt` rule: 1,212. Under a rule using only the newest fetched comment, review or commit (any author): 1,217.
- 0 PRs flip to active, and 5 flip to inactive. This is a lower bound, since bots cannot be filtered without adding unjustifiable scope to the project.
- 931 PRs have an `updatedAt` newer than any fetched comment, review or commit.
- The query has no bot signal: `__typename` is requested only on review requests, and comment authors are dropped by the normalizer.
- Comments are capped at `last: 5` (215 PRs at the cap), reviews at 5 (141 at the cap), commits at `last: 1`.
- GitHub's documentation does not say which events update `PullRequest.updatedAt`.

## What I would change
- I have not tested what moves `updatedAt`, so I cannot say what it includes. The data suggests it reflects events I do not fetch.
- A proper version needs the author type on comments, reviews and commit authors, a larger comment window (20 bot comments could hide an older human one), and probably a smaller page size.
- The 9-day default is a placeholder.