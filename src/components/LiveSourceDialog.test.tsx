import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createSourceController } from "@/data/source-controller";

import { LiveSourceDialog } from "./LiveSourceDialog";

const TOKEN = "made-up-token-abc123";
const EMPTY_TOKEN = "Enter a GitHub token. PR Queue needs it to read your pull requests.";
const EMPTY_REPOSITORY = "Enter a repository as owner/name.";
const BAD_REPOSITORY = "Use owner/name only, not a full URL. For example, rails/rails.";

afterEach(() => vi.restoreAllMocks());

const tokenField = () => screen.getByLabelText("GitHub token");
const repositoryField = () => screen.getByLabelText("Repository (owner/name)");

function renderDialog(onSubmit = vi.fn()) {
  const onClose = vi.fn();
  const view = render(<LiveSourceDialog open onClose={onClose} onSubmit={onSubmit} />);
  return { ...view, onClose, onSubmit };
}

function fillAndSubmit(token: string, repository: string) {
  fireEvent.change(tokenField(), { target: { value: token } });
  fireEvent.change(repositoryField(), { target: { value: repository } });
  fireEvent.click(screen.getByRole("button", { name: "Load pull requests" }));
}

describe("LiveSourceDialog", () => {
  it("opens as a modal, labelled by its heading", () => {
    renderDialog();

    expect(screen.getByRole("dialog", { name: "Use your own repo" })).toHaveAttribute("open");
  });

  it("has labeled fields, and a token input that is masked and cannot be submitted natively", () => {
    renderDialog();

    expect(tokenField()).toHaveAttribute("type", "password");
    expect(tokenField()).toHaveAttribute("autocomplete", "off");
    expect(tokenField()).not.toHaveAttribute("name");
    expect(repositoryField()).toHaveAttribute("placeholder", "owner/repo");
  });

  it("does not put a submitted token in storage, cookies, the URL or the console", async () => {
    const consoleSpies = (["log", "info", "warn", "error", "debug", "trace"] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const dependencies = {
      load: vi.fn(),
      startWorker: vi.fn().mockResolvedValue(undefined),
      stopWorker: vi.fn().mockResolvedValue(undefined),
    };
    const controller = createSourceController(dependencies);
    let done: Promise<void> | undefined;
    renderDialog(vi.fn((source) => (done = controller.setSource(source))));

    fillAndSubmit(TOKEN, "example/repo");
    await done;

    expect(controller.getState().error).toBe("Loading your own repo is not implemented yet");
    expect(JSON.stringify({ ...localStorage })).not.toContain(TOKEN);
    expect(JSON.stringify({ ...sessionStorage })).not.toContain(TOKEN);
    expect(document.cookie).not.toContain(TOKEN);
    expect(window.location.href).not.toContain(TOKEN);
    const logged = consoleSpies.flatMap((spy) => spy.mock.calls.flat());
    expect(logged.map(String).join(" ")).not.toContain(TOKEN);
  });

  it.each([
    ["an empty token", "  ", "example/repo", tokenField, EMPTY_TOKEN],
    ["an empty repository", TOKEN, "  ", repositoryField, EMPTY_REPOSITORY],
    ["a badly formatted repository", TOKEN, "github.com/owner", repositoryField, BAD_REPOSITORY],
    ["a full GitHub URL", TOKEN, "https://github.com/rails/rails", repositoryField, BAD_REPOSITORY],
  ])("rejects %s", (_case, token, repository, field, message) => {
    const { onSubmit } = renderDialog();

    fillAndSubmit(token, repository);

    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveAccessibleDescription(message);
    expect(field()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("focuses the token first when both fields are invalid", () => {
    renderDialog();

    fillAndSubmit("", "");

    expect(tokenField()).toHaveFocus();
    expect(repositoryField()).toHaveAccessibleDescription(EMPTY_REPOSITORY);
  });

  it("trims valid values, passes them on and closes", () => {
    const { onSubmit, onClose } = renderDialog();

    fillAndSubmit(`  ${TOKEN}  `, "  rails/rails  ");

    expect(onSubmit).toHaveBeenCalledWith({ kind: "live", token: TOKEN, owner: "rails", name: "rails" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the values after closing and reopening", () => {
    const { rerender, onClose, onSubmit } = renderDialog();
    fireEvent.change(tokenField(), { target: { value: TOKEN } });
    fireEvent.change(repositoryField(), { target: { value: "rails/rails" } });

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(<LiveSourceDialog open={false} onClose={onClose} onSubmit={onSubmit} />);
    rerender(<LiveSourceDialog open onClose={onClose} onSubmit={onSubmit} />);

    expect(screen.getByRole("dialog")).toHaveAttribute("open");
    expect(tokenField()).toHaveValue(TOKEN);
    expect(repositoryField()).toHaveValue("rails/rails");
  });

  it("links to the token page and says the token is kept in memory only", () => {
    renderDialog();

    const link = screen.getByRole("link", { name: /opens in a new tab/ });
    expect(link).toHaveAttribute(
      "href",
      "https://github.com/settings/personal-access-tokens/new?name=PR+Queue&expires_in=7&pull_requests=read",
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      screen.getByText(
        "Your token is kept in memory only. If you reload the page, you will need to paste it again. Nothing is written back to GitHub.",
      ),
    ).toBeInTheDocument();
  });
});
