import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { agTestIdFor, setupAgTestIds } from "ag-grid-community";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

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

beforeAll(() => setupAgTestIds());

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

    await screen.findByText("Showing 7 PRs");
    expect(screen.getByRole("status")).toHaveClass("sr-only");
    expect(screen.getByText(loadedText)).not.toHaveClass("sr-only");
  });

  describe("viewer select", () => {
    const ownChangesRequested = {
      ...gridRows[0],
      number: 301,
      author: "user-030",
      updatedAt: demoMetadata.capturedAt,
      ciState: "SUCCESS" as const,
      reviewDecision: "CHANGES_REQUESTED" as const,
      requestedReviewers: [],
    };

    async function loadDemoAs(viewerLogin: string) {
      load.mockResolvedValue({ ...loaded, pullRequests: [ownChangesRequested], viewerLogin });
      render(<PullRequestsLoader />);
      fireEvent.click(demoButton());
      await screen.findByText("Loaded 1 pull requests from rails/rails (demo)");
    }

    it("is not shown before demo data is loaded", () => {
      render(<PullRequestsLoader />);

      expect(screen.queryByRole("combobox", { name: "Viewing as" })).not.toBeInTheDocument();
    });

    it("is named by its label and starts on the viewer the data layer returned", async () => {
      await loadDemoAs("user-002");

      const select = screen.getByRole("combobox", { name: "Viewing as" });
      expect(select).toHaveValue("user-002");
      expect(screen.getByRole("option", { name: "user-030 (most changes requested)" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "user-002 (most review requests)" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "user-025 (most authored PRs)" })).toBeInTheDocument();
    });

    it("updates the flags, the count and the live region once when the viewer changes", async () => {
      await loadDemoAs("user-002");
      expect(await screen.findByText("Nothing needs attention")).toBeInTheDocument();
      const announced: string[] = [];
      const status = screen.getByRole("status");
      const observer = new MutationObserver(() => announced.push(status.textContent ?? ""));
      observer.observe(status, { childList: true, characterData: true, subtree: true });

      fireEvent.change(screen.getByRole("combobox", { name: "Viewing as" }), {
        target: { value: "user-030" },
      });

      expect(await screen.findByRole("radio", { name: "Needs attention (1)" })).toBeChecked();
      expect(await screen.findByTestId(agTestIdFor.cell("301", "flags"))).toHaveTextContent(
        "Changes Requested",
      );
      expect(screen.queryByText("Nothing needs attention")).not.toBeInTheDocument();
      await waitFor(() => expect(status).toHaveTextContent("Showing 1 PRs"));
      observer.disconnect();
      expect(announced.filter((text) => text === "Showing 1 PRs")).toHaveLength(1);
    });
  });

  describe("ready to merge criteria", () => {
    const toggleCriterion = (name: string) =>
      fireEvent.click(screen.getByRole("checkbox", { name }));
    const openCriteria = () =>
      fireEvent.click(screen.getByRole("button", { name: "Merge Criteria" }));

    it("announces each change once, even when the message repeats", async () => {
      load.mockResolvedValue({ ...loaded, viewerLogin: "user-b" });
      render(<PullRequestsLoader />);
      fireEvent.click(demoButton());
      await screen.findByText("Loaded 6 pull requests from rails/rails (demo)");
      openCriteria();
      const announced: string[] = [];
      const status = screen.getByRole("status");
      const observer = new MutationObserver(() => announced.push(status.textContent ?? ""));
      observer.observe(status, { childList: true, characterData: true, subtree: true });
      const message = "1 ready to merge. Showing 6 PRs";

      toggleCriterion("Approved");
      await waitFor(() => expect(announced).toEqual([message]));

      toggleCriterion("Not a draft");
      await waitFor(() => expect(announced).toEqual([message, message]));
      observer.disconnect();
    });

    it("announces nothing before data is loaded, so the loaded message still shows", async () => {
      load.mockResolvedValue(loaded);
      render(<PullRequestsLoader />);
      openCriteria();

      toggleCriterion("Approved");
      expect(screen.getByRole("status")).toHaveTextContent("0 pull requests loaded");

      fireEvent.click(demoButton());
      await waitFor(() =>
        expect(screen.getByRole("status")).toHaveTextContent(
          "Loaded 6 pull requests from rails/rails (demo)",
        ),
      );
    });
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
