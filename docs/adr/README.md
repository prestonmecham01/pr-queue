# Architecture Decision Records

Short records of decisions made in this project: what was decided, why, and what was rejected. Write one when a decision is made, not afterwards.

Files are named `NNNN-short-title.md` (for example `0001-nextjs-static-export.md`) so they sort in order.

## Template

Copy this into a new file. Keep it short. A few sentences per section is enough.

```markdown
# NNNN. Title

**Date:** YYYY-MM-DD
**Status:** Proposed | Accepted | Superseded by NNNN

## Headline
One sentence: the decision and the main reason.

## Decision
What was decided.

## Why
The reasons, and the constraints that shaped it.

## Alternatives rejected
- Option: why it was rejected.

## Evidence
Numbers, measurements, test results, links to docs. Write "none yet" if there is none.

## What I would change
Known weaknesses, and what would make me revisit this.
```

Decisions and numbers must be the author's own and verified.

## Index

| # | Decision | Status |
|---|----------|--------|
| [0001](0001-ci-parallel-jobs-and-triggers.md) | CI runs parallel check jobs; triggers limited to PRs and main | Accepted |
| [0002](0002-vercel-hosting.md) | Host the static export on Vercel | Accepted |
| [0003](0003-pat-auth.md) | Fine-grained read-only PAT held in memory for GitHub auth | Accepted |
| [0004](0004-ai-assisted-coding.md) | AI-Assisted Coding Disclosure | Accepted |
| [0005](0005-demo-repo.md) | Demo data source: rails/rails, full capture at 25 per page | Accepted |
| [0006](0006-timestamp-handling.md) | Handling timestamps across the application | Accepted |
| [0007](0007-last-updated-at-inactive.md) | Using updatedAt for the inactive flag | Accepted |
| [0008](0008-flag-rules-and-ranking.md) | How flag rules and rankings are determined | Accepted |
| [0009](0009-msw-vs-fallback.md) | MSW setup vs not using a fallback | Accepted |