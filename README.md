# PR Queue

Client-side PR triage dashboard that ranks pull requests by what needs attention first, and shows why. Next.js static export and AG-Grid, with no backend. Today it runs in demo mode, with no login. Using your own repository with a GitHub token, and local storage in IndexedDB, are planned.

> **Status: work in progress (Sprint 2 of 6).** Demo mode works. Real GitHub data does not yet.

**Live demo:** https://pr-queue.vercel.app/ (select "Try with demo data")

## What it does now

- Loads a pseudonymized snapshot of open pull requests from `rails/rails`, with no login.
- Flags pull requests with five rules: ready to merge (your own PR), review requested of you, changes requested on your PR, CI failing, and no activity for 7 or more days.
- Shows "Needs attention" (flagged PRs) by default, with a toggle to "All".
- Ranks by priority: the rules in the order above, then more flags, then oldest update.
- The Flags column header cycles priority order, reversed, and original order.
- Shows each row's flags as text, so color is not the only signal. A Details side panel gives the full reasons, plus reviewers, reviews, CI, labels and activity.
- Keyboard: Enter or Space on a Details cell or button opens the panel. Escape closes it and returns focus.

## Planned

- Real-data mode using a read-only GitHub Personal Access Token, which will be held in memory only. Nothing will be written back to GitHub.
- A rate-limit footer and a "Clear local data / sign out" button.
- Local snooze, dismiss and mark-reviewed, stored in IndexedDB, and an "Open on GitHub" link.
- Caching, an inactivity threshold input, a sort dropdown, hiding flag types, and Saved Views.

## Known limitations

- "Review requested of you" only matches requests sent to you directly, not to a team you're on.
- In the demo, "now" is the date the data was captured. The page shows that date after the demo loads.
- "Needs attention" covers most of the demo table because the 7-day inactivity threshold is a placeholder.
- The demo starts as user-002, who has no "changes requested" flags. Use the "Viewing as" menu to switch to user-030 to see them.
- The demo data has no approved pull requests, so "Ready to Merge" does not appear while "Approved" is required. Turning that off in `FLAG_CONFIG` shows it; there is no menu for it yet.
- GitHub's review decision is empty on repositories that don't require reviews, so "Ready to Merge" won't appear there while "Approved" is required.
- "No change requests" relies on GitHub's review decision only, so a change request can be missed when that is empty.
- PRs with no CI configured count as passing.

## Accessibility

The grid and side panel were reviewed against WCAG 2.2 AA by reading the code. Findings are not yet all fixed or manually verified. No conformance claim is made. This is a sample project.

## Tech

- Next.js (static export), React, TypeScript, Tailwind CSS
- AG-Grid Community
- MSW, which answers the app's GitHub GraphQL requests with the demo snapshot
- Vitest, Testing Library, Playwright and axe-core, ESLint with jsx-a11y
- GitHub Actions, hosted on Vercel

## Project docs

- [Project plan](docs/PLAN.md)
- [Design decisions (ADRs)](docs/adr/)

## License

[MIT](LICENSE)
