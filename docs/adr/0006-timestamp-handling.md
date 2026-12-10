# 0006. Timestamp handling

**Date:** 2026-12-10
**Status:** Accepted

## Headline
Time based logic takes `now` as an input, and the demo uses its capture date as `now`, so the demo is a fixed snapshot.

## Decision
- Functions that depend on the current time, such as `getFlags` and the relative-time formatter, receive `now` as a parameter. None of them call `Date.now()`.
- In demo mode, `now` is the capture date (November 29, 2026, stored in `metadata.json`), and the landing page shows a note with that date. Live mode is planned for Sprint 3 and will use the current time.
- The grid shows dates as relative text with `Intl.RelativeTimeFormat`, inside `<time dateTime>`. The details panel shows absolute date and time with `Intl.DateTimeFormat`.
- Timestamps stay as GitHub's ISO strings and are parsed where they are used. The normalizer does not validate them.
- "Inactive" counts whole 24-hour days.

## Why
- Passing `now` in makes the flag rules and the formatting testable with a fixed date.
- A snapshot means the same data always produces the same view. The demo does not change as real time passes, and the capture-date note tells viewers what they are looking at.

## Alternatives rejected
- Using the real current date in demo mode: relative times and flags would drift away from the captured data over time.
- Re-dating the data to fit today: not considered when I made the decision. I would reject it, because it needs extra data work on every render just to show the same thing.
- Calling `Date.now()` inside each function: it makes tests depend on the real clock.

## Evidence
- Tests with a fixed `now` cover the exact threshold, 6.99 days and a future date.
- The capture date is in `metadata.json`.
- 0 invalid `updatedAt` values across 1,269 PRs.
- The grid's relative formatter and the details panel's formatter pin the locale to English. The landing note pins `en-US` and the UTC time zone.
- MDN: [Intl.RelativeTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat) and [Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat).

## What I would change
- When live mode ships, decide whether `now` is set once at load or refreshed. If set once, relative times go stale in a long session.
- The locale is pinned to English, so the app is not localized.