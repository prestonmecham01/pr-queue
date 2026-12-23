"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import type { Source } from "@/data/source-controller";

type LiveSource = Extract<Source, { kind: "live" }>;

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (source: LiveSource) => void;
};

type Errors = { token?: string; repository?: string };

const REPOSITORY_PATTERN = /^[\w-]+\/[\w.-]+$/;

const TOKEN_HELP_URL =
  "https://github.com/settings/personal-access-tokens/new?name=PR+Queue&expires_in=7&pull_requests=read";

const BUTTON = "cursor-pointer rounded border border-gray-500 bg-gray-50 px-3 py-1 text-gray-900";

const INPUT = "block w-full rounded border border-gray-500 px-3 py-1 aria-invalid:border-2 aria-invalid:border-red-700";

function validate(token: string, repository: string): Errors {
  const errors: Errors = {};

  if (!token) {
    errors.token = "Enter a GitHub token. PR Queue needs it to read your pull requests.";
  }

  if (!repository) {
    errors.repository = "Enter a repository as owner/name.";
  } else if (!REPOSITORY_PATTERN.test(repository)) {
    errors.repository = "Use owner/name only, not a full URL. For example, rails/rails.";
  }

  return errors;
}

export function LiveSourceDialog({ open, onClose, onSubmit }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tokenRef = useRef<HTMLInputElement>(null);
  const repositoryRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const headingId = `${id}-heading`;
  const tokenId = `${id}-token`;
  const tokenErrorId = `${id}-token-error`;
  const repositoryId = `${id}-repository`;
  const repositoryErrorId = `${id}-repository-error`;

  const [token, setToken] = useState("");
  const [repository, setRepository] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedToken = token.trim();
    const trimmedRepository = repository.trim();
    const found = validate(trimmedToken, trimmedRepository);
    setErrors(found);

    if (found.token) {
      tokenRef.current?.focus();
    } else if (found.repository) {
      repositoryRef.current?.focus();
    } else {
      const [owner, name] = trimmedRepository.split("/");
      onSubmit({ kind: "live", token: trimmedToken, owner, name });
      dialogRef.current?.close();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded bg-white p-4 text-gray-900 backdrop:bg-black/40"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={headingId} className="text-lg font-semibold">
          Use your own repo
        </h2>
        <button type="button" className={BUTTON} onClick={() => dialogRef.current?.close()}>
          Close
        </button>
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1">
          <label htmlFor={tokenId} className="block font-semibold">
            GitHub token
          </label>
          {/* No name attribute: a native form submit must not put the token in the URL. */}
          <input
            ref={tokenRef}
            id={tokenId}
            type="password"
            autoComplete="off"
            value={token}
            onChange={({ target }) => setToken(target.value)}
            aria-invalid={Boolean(errors.token)}
            aria-describedby={errors.token ? tokenErrorId : undefined}
            className={INPUT}
          />
          {errors.token && (
            <p id={tokenErrorId} className="text-sm text-red-700">
              {errors.token}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor={repositoryId} className="block font-semibold">
            Repository (owner/name)
          </label>
          <input
            ref={repositoryRef}
            id={repositoryId}
            type="text"
            placeholder="owner/repo"
            value={repository}
            onChange={({ target }) => setRepository(target.value)}
            aria-invalid={Boolean(errors.repository)}
            aria-describedby={errors.repository ? repositoryErrorId : undefined}
            className={INPUT}
          />
          {errors.repository && (
            <p id={repositoryErrorId} className="text-sm text-red-700">
              {errors.repository}
            </p>
          )}
        </div>

        <div className="space-y-2 text-sm">
          <p>
            <a href={TOKEN_HELP_URL} target="_blank" rel="noopener noreferrer" className="text-[color:LinkText] underline">
              Create a token on GitHub (opens in a new tab)
            </a>
          </p>
          <p>
            Your token is kept in memory only. If you reload the page, you will need to paste it
            again. Nothing is written back to GitHub.
          </p>
        </div>

        <button type="submit" className={BUTTON}>
          Load pull requests
        </button>
      </form>
    </dialog>
  );
}
