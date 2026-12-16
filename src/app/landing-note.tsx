"use client";

import { useEffect, useState } from "react";

type Metadata = { source: string; capturedAt: string };

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

async function fetchNote(): Promise<string> {
  const response = await fetch("/demo/metadata.json");
  
  if (!response.ok) throw new Error(`Demo metadata failed to load: HTTP ${response.status}`);

  const { source, capturedAt } = (await response.json()) as Metadata;
  const date = dateFormat.format(new Date(capturedAt));

  return `Demo uses a pseudonymized snapshot of public pull request data captured on ${date} from ${source}. Ages are counted from that date.`;
}

export function LandingNote() {
  const [note, setNote] = useState("");

  useEffect(() => {
    fetchNote().then(setNote).catch(() => {});
  }, []);

  if (!note) return null;

  return <p className="text-sm">{note}</p>;
}
