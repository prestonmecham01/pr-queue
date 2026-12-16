import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { gridRows } from "@/components/pull-request-rows.fixture";
import { getPullRequests } from "@/data/get-pull-requests";

import demoMetadata from "../../public/demo/metadata.json";
import PullRequestsLoader from "./pull-requests-loader";

vi.mock("@/data/get-pull-requests", () => ({ getPullRequests: vi.fn() }));
vi.mock("@/mocks/demo-worker", () => ({
  startDemoWorker: vi.fn(async () => {}),
  stopDemoWorker: vi.fn(async () => {}),
}));

const load = vi.mocked(getPullRequests);
const loaded = { pullRequests: gridRows, totalCount: gridRows.length, viewerLogin: "user-a" };
const metadata = { source: "example/repo", capturedAt: "2026-12-01T23:00:00Z" };

beforeEach(() => {
  load.mockReset();
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(metadata)));
});
afterEach(() => vi.unstubAllGlobals());

const demoButton = () => screen.getByRole("button", { name: "Try with demo data" });
const ownRepoButton = () => screen.getByRole("button", { name: "Use your own repo (Coming soon)" });

describe("PullRequestsLoader", () => {
  it("shows the note with the capture date and repo once demo data is loaded", async () => {
    load.mockResolvedValue(loaded);
    render(<PullRequestsLoader />);
    expect(screen.queryByText(/pseudonymized snapshot/)).not.toBeInTheDocument();

    fireEvent.click(demoButton());

    expect(
      await screen.findByText(
        "Demo uses a pseudonymized snapshot of public pull request data captured on December 1, 2026 from example/repo. Ages are counted from that date.",
      ),
    ).toBeInTheDocument();
  });

  it("disables the buttons while loading and keeps the demo button disabled after success", async () => {
    let finish: () => void = () => {};
    load.mockImplementation((_options, onProgress) => {
      onProgress?.({ page: 1, totalPages: 2 });
      return new Promise((resolve) => (finish = () => resolve(loaded)));
    });
    render(<PullRequestsLoader />);
    expect(screen.getByRole("status")).toHaveTextContent("0 pull requests loaded");
    expect(demoButton()).toHaveAttribute("aria-disabled", "false");
    expect(ownRepoButton()).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(demoButton());

    expect(await screen.findByRole("progressbar", { name: "Loading page 1 of 2" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading pull requests");
    expect(demoButton()).toHaveAttribute("aria-disabled", "true");
    expect(ownRepoButton()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(demoButton());
    expect(load).toHaveBeenCalledTimes(1);

    finish();

    expect(await screen.findByText("Loaded 6 pull requests from rails/rails (demo)")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(demoButton()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(demoButton());
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("keeps the loaded message on screen after switching views", async () => {
    const quietRow = {
      ...gridRows[0],
      number: 999,
      updatedAt: demoMetadata.capturedAt,
      ciState: "SUCCESS" as const,
      reviewDecision: null,
      requestedReviewers: [],
    };
    load.mockResolvedValue({ ...loaded, pullRequests: [...gridRows, quietRow] });
    render(<PullRequestsLoader />);
    fireEvent.click(demoButton());
    const loadedText = "Loaded 7 pull requests from rails/rails (demo)";
    await screen.findByText(loadedText);

    fireEvent.click(screen.getByRole("radio", { name: /^All/ }));

    expect(await screen.findByText("Showing 7 PRs")).toHaveClass("sr-only");
    expect(screen.getByText(loadedText)).not.toHaveClass("sr-only");
  });

  it("enables the demo button again after a failed load", async () => {
    load.mockRejectedValue(new Error("boom"));
    render(<PullRequestsLoader />);

    fireEvent.click(demoButton());

    expect(await screen.findByText("boom")).toBeInTheDocument();
    expect(demoButton()).toHaveAttribute("aria-disabled", "false");
    expect(ownRepoButton()).toHaveAttribute("aria-disabled", "true");
  });
});
