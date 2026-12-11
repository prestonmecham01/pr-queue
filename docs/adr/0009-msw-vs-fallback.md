# 0009. MSW vs fallback

**Date:** 2026-12-10
**Status:** Accepted

## Headline
The demo serves the captured data through MSW, so it runs the app's real GraphQL call and response shape, and the data file downloads only when the user starts the demo.

## Decision
- In demo mode, MSW intercepts the app's GraphQL requests and returns the captured data in the same response shape. The app's fetch and pagination code is unchanged.
- The worker file is generated into `public/`. One shared handlers module is used by the browser worker and by the Vitest Node server.
- The worker starts only when the user clicks Try Demo, through a dynamic import. The source controller owns the mode, so components have no `isDemo` checks.
- The demo data is a static file, `public/demo/pull-requests.json`. It is copied into the build and served by Vercel at `/demo/pull-requests.json`. It is requested only after demo mode starts and the first GraphQL request is made. A normal page load never requests it.
- The handler returns `viewer { login }` as `user-002`, and `pageInfo` has only `hasNextPage` and `endCursor`.
- `graphql` is installed because MSW needs it.

## Why
- The demo and live modes make the same GraphQL call and expect the same response shape, so the demo exercises the real code. Only the network is mocked.
- The data stays out of the app bundle and downloads only when the demo starts.
- The same handlers also serve the tests.
- Demo versus a personal repository is a binary choice made with a button.

## Alternatives rejected
- A fallback that loads the data directly without MSW, bundled with the app. It was the contingency if MSW could not run on the static export. MSW worked, so it was not needed. It would also skip the real fetch and pagination path and put the data in the bundle.
- A `?demo` URL parameter: replaced by the Try Demo button for ease of use.
- Starting the worker on hover: rejected, because the choice is binary and made with a button.

## Evidence
- MSW works on the static export, tested in the browser.
- Vitest runs the same handlers. One test pages with `first = 2` and follows `endCursor`. Another checks that `user-002` is the most review-requested user in the snapshot.
- A Playwright test in CI clicks Try Demo and checks that rows appear, against the built static export.
- In a production build, the demo data is not in any bundle. It exists only as the static file in the build output.
- MSW is lazy-loaded. It loads only after Try Demo is clicked.

## What I would change
- The app has no server-side code, but the demo requests one static file from the app's own host, so it will not work offline.
- If the worker fails to start, the page still loads but no data does, and the user has to reload the page and try again.