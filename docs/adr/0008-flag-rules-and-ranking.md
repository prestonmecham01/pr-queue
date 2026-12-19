# 0008. Flag rules and ranking

**Date:** 2026-12-10
**Status:** Accepted

## Headline
Five flags are checked in a fixed order, and PRs are ranked by their best flag, then by flag count, then by oldest update.

## Decision
Each PR gets zero or more flags from a pure function, `getFlags(pr, now, config, viewerLogin)`:

| Flag | Fires when | Reason text |
|---|---|---|
| `readyToMerge` | The PR author is the viewer, at least one criterion in `FLAG_CONFIG.readyToMerge` is on, and every criterion that is on holds: approved, CI not `FAILURE` or `ERROR`, not a draft, no changes requested. All are on by default. A null author never matches. Case is ignored. | Meets your ready-to-merge criteria |
| `reviewRequested` | The viewer is a requested reviewer with `kind === "User"`. Teams are skipped. Case is ignored. | Review requested of you |
| `changesRequested` | The PR author is the viewer and `reviewDecision === "CHANGES_REQUESTED"`. A null author never matches. Case is ignored. | Changes requested on your PR |
| `ciFailing` | `ciState` is `FAILURE` or `ERROR`. | CI failing |
| `inactive` | Whole days since `updatedAt` are at least `FLAG_CONFIG.inactiveDays` (default 7). | No activity for N days ("1 day" when N is 1) |

Ranking uses a separate pure function:
1. A PR whose highest priority flag comes earlier in the list ranks first. The list order is `readyToMerge`, `reviewRequested`, `changesRequested`, `ciFailing`, `inactive`.
2. If those tie, the PR with more flags ranks first.
3. If that ties too, the PR with the older `updatedAt` ranks first.
4. PRs with no flags rank after all flagged PRs, then follow rule 3.

`ciFailing` and `inactive` apply to every PR. `readyToMerge`, `reviewRequested` and `changesRequested` depend on the viewer. The grid opens on "Needs attention" (PRs with at least one flag), with a toggle to "All". The Flags column header cycles priority order, reversed priority order, then GitHub's original order.

## Why
- Each flag maps to something a person can do: merge, review, fix, investigate, or follow up.
- Ready to merge ranks first because these PRs are the closest to getting into main and are the easiest way to clear the queue.
- After that, the priority order puts a PR where someone is waiting on you first, then your own blocked PR, then CI failures, then inactivity.
- Applying CI and inactivity flags to every PR keeps them useful on a small repository, where only a few PRs match.
- Keeping the flag logic and the ranking as pure functions makes both easy to test with fixed inputs.
- Keeping GitHub's original order available matters, because users will recognize it.

## Alternatives rejected
- A "large PR" flag: size is not something a person acts on.
- A highlighted row: it competes with hover, selection and the CI colors, and in the Needs attention view every row is flagged anyway.
- Pre-sorting the data by priority: it would remove GitHub's original order as an option.
- Limiting CI and inactivity flags to the viewer's own PRs: it would hide useful signals on small repositories.

## Evidence
- `reviewDecision` across the 1,269 demo PRs: null 1,225, `CHANGES_REQUESTED` 44, `APPROVED` 0, `REVIEW_REQUIRED` 0.
- The 44 PRs with changes requested come from 42 different authors.
- The demo user (user-002) is a requested reviewer on 24 PRs, the most of any user. They authored 3 PRs, none with changes requested.
- Vitest covers each flag, the thresholds, case handling, null authors, flag order, input immutability, and the ranking function (priority, flag count, oldest first, unflagged last).

## What I would change
- Known limitation: a `null` `reviewDecision` can hide approvals and change requests. In the demo data, 41 PRs with a `null` decision have an approving review and 2 have a change-request review, counting the last 5 reviews on each PR.
- `changesRequested` never fires for the default demo user (user-002). The demo now has a "Viewing as" menu, so it can be seen as user-030.
- The priority order is a judgment, not a measurement.
- The 7-day inactive threshold is a placeholder. At 7 days, 1,212 of the 1,269 demo PRs are inactive, so Needs attention is close to the whole table. An external threshold input is planned for Sprint 4, and Saved Views will keep the user's choice.
- A flag filter (choose which flags to show) is a future task.