import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Flag } from "@/data/get-flags";
import type { PullRequest } from "@/data/pull-request";

import { DetailsPanel } from "./DetailsPanel";

const pr: PullRequest = {
  number: 42,
  title: "A very long title that must never be cut off by the side panel at all",
  url: "https://github.com/example/repo/pull/42",
  isDraft: true,
  author: "user-a",
  createdAt: "2026-11-03T09:05:00Z",
  updatedAt: "2026-11-04T10:30:00Z",
  additions: 1,
  deletions: 1,
  reviewDecision: "APPROVED",
  labels: [
    { name: "bug", color: "d73a4a" },
    { name: "docs", color: "0075ca" },
  ],
  requestedReviewers: [
    { kind: "User", name: "user-b" },
    { kind: "Team", name: "core" },
  ],
  latestReviews: [{ state: "APPROVED", submittedAt: "2026-11-04T08:00:00Z", author: "user-b" }],
  commentCount: 3,
  recentCommentDates: [],
  lastCommitDate: null,
  ciState: "FAILURE",
};

const quiet: PullRequest = {
  ...pr,
  isDraft: false,
  reviewDecision: null,
  labels: [],
  requestedReviewers: [],
  latestReviews: [],
  ciState: "NONE",
};

const flags: Flag[] = [{ type: "ciFailing", reason: "CI failing" }];

function renderPanel(row: PullRequest | null, rowFlags: Flag[] = [], onClose = vi.fn()) {
  const flagsByNumber = new Map([[row?.number ?? 0, rowFlags]]);
  render(<DetailsPanel pr={row} flagsByNumber={flagsByNumber} onClose={onClose} />);
  return onClose;
}

function section(name: string) {
  return screen.getByRole("heading", { name }).parentElement as HTMLElement;
}

describe("DetailsPanel", () => {
  it("is closed when no PR is selected", () => {
    renderPanel(null);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens as a modal, labelled by the PR heading", () => {
    renderPanel(pr, flags);

    const name = `PR #42: ${pr.title}`;
    const dialog = screen.getByRole("dialog", { name });
    expect(dialog).toHaveAttribute("open");
    expect(within(dialog).getByRole("heading", { level: 2 })).toHaveTextContent(name);
  });

  it("shows Draft status, with no separate Title section", () => {
    renderPanel(pr, flags);

    expect(screen.queryByRole("heading", { name: "Title" })).not.toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
  });

  it("shows no status text for a PR that is not a draft", () => {
    renderPanel(quiet);

    expect(screen.queryByText("Draft")).not.toBeInTheDocument();
    expect(screen.queryByText("Open")).not.toBeInTheDocument();
  });

  it("shows each flag once, as its full reason", () => {
    renderPanel(pr, flags);

    const items = within(section("Why it's flagged")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["CI failing"]);
  });

  it("shows the review decision, reviewers and reviews in separate sections", () => {
    renderPanel(pr);

    expect(screen.queryByRole("heading", { name: "Review" })).not.toBeInTheDocument();
    expect(section("Review decision")).toHaveTextContent("Approved");
    const reviewers = section("Requested reviewers");
    expect(within(reviewers).getByText("user-b")).toBeInTheDocument();
    expect(within(reviewers).getByText("core (team)")).toBeInTheDocument();
    const reviews = section("Reviews (latest 5 shown)");
    expect(within(reviews).getByText("user-b, Approved")).toBeInTheDocument();
    expect(reviews.querySelector("time")).toHaveAttribute("datetime", "2026-11-04T08:00:00Z");
  });

  it("shows the CI state, labels and activity", () => {
    renderPanel(pr);

    expect(section("CI")).toHaveTextContent("Failure");
    expect(section("Labels")).toHaveTextContent("bugdocs");
    const activity = section("Activity");
    expect(activity).toHaveTextContent("Comments: 3");
    expect(activity.querySelectorAll("time")).toHaveLength(2);
    expect(activity.querySelector("time")).toHaveAttribute("datetime", pr.createdAt);
  });

  it("shows the empty states", () => {
    renderPanel(quiet);

    expect(section("Why it's flagged")).toHaveTextContent("No flags");
    expect(section("Review decision")).toHaveTextContent("No decision");
    expect(section("Requested reviewers")).toHaveTextContent("No requested reviewers");
    expect(section("Reviews (latest 5 shown)")).toHaveTextContent("No reviews");
    expect(section("CI")).toHaveTextContent("No CI");
    expect(section("Labels")).toHaveTextContent("No labels");
  });

  it("calls onClose from the Close button", () => {
    const onClose = renderPanel(pr);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the dialog closes, as Escape does", () => {
    const onClose = renderPanel(pr);

    fireEvent(screen.getByRole("dialog"), new Event("close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on a click outside the panel, but not on one inside it", () => {
    const onClose = renderPanel(pr);
    const dialog = screen.getByRole("dialog");
    // jsdom has no layout, so every edge is 0: (0, 0) is inside, (50, 50) is outside.
    fireEvent.click(dialog, { clientX: 0, clientY: 0 });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(dialog, { clientX: 50, clientY: 50 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps showing the last PR after the selection clears", () => {
    const { rerender } = render(
      <DetailsPanel pr={pr} flagsByNumber={new Map()} onClose={vi.fn()} />,
    );

    rerender(<DetailsPanel pr={null} flagsByNumber={new Map()} onClose={vi.fn()} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { hidden: true })).toHaveTextContent(pr.title);
  });
});
