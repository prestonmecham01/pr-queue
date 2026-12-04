// @vitest-environment node
// MSW's Node server runs in Node, not jsdom (as in MSW's Vitest quick start).
import { http, HttpResponse } from "msw/http";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi, type MockInstance } from "vitest";

import { DEMO_VIEWER_LOGIN } from "@/mocks/handlers";
import { fixturePullRequests } from "@/mocks/fixture";
import { server } from "@/mocks/node";
import { getPullRequests } from "./get-pull-requests";

const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
const TOKEN = "test-token-abc123";
const options = { token: TOKEN, owner: "example", name: "repo" };

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
afterAll(() => server.close());

// Builds a page response in the same shape as the default handler.
function pageResponse(nodes: unknown[], totalCount: number, endCursor: string | null) {
  return HttpResponse.json({
    data: {
      viewer: { login: DEMO_VIEWER_LOGIN },
      repository: {
        pullRequests: {
          totalCount,
          nodes,
          pageInfo: { hasNextPage: endCursor !== null, endCursor },
        },
      },
    },
  });
}

const MAX_TURNS = 1000;

async function skipNextRetryWait(ms: number) {
  let turns = 0;
  while (vi.getTimerCount() === 0) {
    if (++turns > MAX_TURNS) {
      throw new Error("The retry wait was never scheduled");
    }
    await new Promise((resolve) => setImmediate(resolve));
  }
  await vi.advanceTimersByTimeAsync(ms);
}

// AbortSignal.timeout runs on the real clock, so first wait in real time until
// the retry wait of this length is scheduled, then skip it on the fake clock.
async function skipRetryWaitAfterTimeout(setTimeoutSpy: MockInstance<typeof setTimeout>, ms: number) {
  await vi.waitFor(() => expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), ms));
  await vi.advanceTimersByTimeAsync(ms);
}

// A fetch that never answers: only the request's own signal can end it. Used
// instead of MSW because Node's fetch has an internal timer that runs on
// setTimeout, so moving the fake clock could end a pending request early.
function hangingFetch(_url: unknown, init?: RequestInit) {
  return new Promise<Response>((_, reject) => {
    const signal = init?.signal;
    signal?.addEventListener("abort", () => reject(signal.reason));
  });
}

describe("getPullRequests", () => {
  it("follows endCursor across two pages and normalizes every PR", async () => {
    const result = await getPullRequests({ ...options, pageSize: 3 });

    expect(result.pullRequests.map((pr) => pr.number)).toEqual([105, 104, 103, 102, 101]);
    expect(result.pullRequests[0].author).toBe("user-a");
    expect(result.totalCount).toBe(5);
    expect(result.viewerLogin).toBe(DEMO_VIEWER_LOGIN);
  });

  it("calls onProgress after every page with page and totalPages", async () => {
    const onProgress = vi.fn();

    await getPullRequests({ ...options, pageSize: 3 }, onProgress);

    expect(onProgress.mock.calls).toEqual([
      [{ page: 1, totalPages: 2 }],
      [{ page: 2, totalPages: 2 }],
    ]);
  });

  it("keeps one copy of a PR that appears on two pages (the later copy)", async () => {
    const [pr105, pr104, pr103] = fixturePullRequests;
    const updated105 = { ...pr105, title: "Updated title" };
    server.use(
      http.post(GITHUB_GRAPHQL_URL, async ({ request }) => {
        const { variables } = (await request.json()) as { variables: { after: string | null } };
        return variables.after === null
          ? pageResponse([pr105, pr104], 3, "2")
          : pageResponse([updated105, pr103], 3, null);
      }),
    );

    const result = await getPullRequests({ ...options, pageSize: 2 });

    expect(result.pullRequests.map((pr) => pr.number)).toEqual([105, 104, 103]);
    expect(result.pullRequests[0].title).toBe("Updated title");
  });

  it("sends the token as a Bearer Authorization header", async () => {
    let authorization: string | null = null;
    server.use(
      http.post(GITHUB_GRAPHQL_URL, ({ request }) => {
        authorization = request.headers.get("Authorization");
        return pageResponse([], 0, null);
      }),
    );

    await getPullRequests(options);

    expect(authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("retries after a 502 and then succeeds", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    server.use(
      http.post(GITHUB_GRAPHQL_URL, () => new HttpResponse("<html>Bad Gateway</html>", { status: 502 }), {
        once: true,
      }),
    );

    const promise = getPullRequests(options);
    await skipNextRetryWait(2000);
    const result = await promise;

    expect(result.pullRequests).toHaveLength(5);
  });

  it("throws after three 502s in a row", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    server.use(
      http.post(GITHUB_GRAPHQL_URL, () => new HttpResponse("<html>Bad Gateway</html>", { status: 502 })),
    );

    const promise = getPullRequests(options);

    const assertion = expect(promise).rejects.toThrow("GitHub API returned 502 after 3 attempts");

    await skipNextRetryWait(2000);
    await skipNextRetryWait(4000);
    await assertion;
  });

  it("retries after a request times out and then succeeds", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");

    vi.stubGlobal("fetch", vi.fn(fetch).mockImplementationOnce(hangingFetch));

    const promise = getPullRequests({ ...options, requestTimeoutMs: 50 });
    await skipRetryWaitAfterTimeout(setTimeoutSpy, 2000);

    expect((await promise).pullRequests).toHaveLength(5);
  });

  it("throws after three timeouts in a row", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    const fetchMock = vi.fn(hangingFetch);
    vi.stubGlobal("fetch", fetchMock);

    const promise = getPullRequests({ ...options, requestTimeoutMs: 50 });
    const assertion = expect(promise).rejects.toThrow("GitHub API request timed out after 3 attempts");

    await skipRetryWaitAfterTimeout(setTimeoutSpy, 2000);
    await skipRetryWaitAfterTimeout(setTimeoutSpy, 4000);
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("throws on a 401 without putting the token in the message", async () => {
    server.use(
      http.post(GITHUB_GRAPHQL_URL, () =>
        HttpResponse.json({ message: "Bad credentials" }, { status: 401 }),
      ),
    );

    const error = await getPullRequests(options).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("GitHub API request failed with status 401");
    expect((error as Error).message).not.toContain(TOKEN);
  });

  it("throws a clear error when the response is not JSON", async () => {
    server.use(
      http.post(GITHUB_GRAPHQL_URL, () => new HttpResponse("<html>Oops</html>", { status: 200 })),
    );

    await expect(getPullRequests(options)).rejects.toThrow(
      "GitHub API returned a response that is not JSON (status 200)",
    );
  });

  it("throws with the GraphQL error messages", async () => {
    server.use(
      http.post(GITHUB_GRAPHQL_URL, () =>
        HttpResponse.json({
          data: null,
          errors: [{ message: "Could not resolve to a Repository" }],
        }),
      ),
    );

    await expect(getPullRequests(options)).rejects.toThrow(
      "GitHub GraphQL error: Could not resolve to a Repository",
    );
  });
});
