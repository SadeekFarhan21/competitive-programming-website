"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LIMITS } from "../../lib/idea-limits";

// Submits an idea to /api/ideas, then opens /ideas. The passcode can be kept
// in this browser so it only has to be typed once.

const STORE_KEY = "ideas-passcode";

function stored(): string {
  try {
    return localStorage.getItem(STORE_KEY) ?? "";
  } catch {
    return "";
  }
}

function remember(passcode: string | null) {
  try {
    if (passcode) localStorage.setItem(STORE_KEY, passcode);
    else localStorage.removeItem(STORE_KEY);
  } catch {
    // Storage can be unavailable; the form still works without it
  }
}

const FIELD =
  "mt-1 w-full rounded-md border border-neutral-800 bg-neutral-900/50 px-3 py-2 text-sm text-white placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none";

export default function IdeaForm({ site }: { site: string }) {
  const [passcode, setPasscode] = useState("");
  const [keep, setKeep] = useState(false);
  const [status, setStatus] = useState<{ kind: "error" | "busy"; text: string } | null>(null);

  useEffect(() => {
    const saved = stored();
    if (saved) {
      setPasscode(saved);
      setKeep(true);
    }
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setStatus({ kind: "busy", text: "Saving…" });
    try {
      const response = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site,
          title: form.get("title"),
          body: form.get("body"),
          author: form.get("author"),
          passcode,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setStatus({ kind: "error", text: result.error ?? "Could not save the idea." });
        return;
      }
      remember(keep ? passcode : null);
      window.location.href = `/ideas#idea-${result.idea?.id ?? ""}`;
    } catch {
      setStatus({ kind: "error", text: "Could not reach the server. Try again." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-4 text-sm text-neutral-300">
      <label className="block">
        Idea
        <input name="title" required maxLength={LIMITS.title} className={FIELD} placeholder="A short title" />
      </label>
      <label className="block">
        Details <span className="text-neutral-500">(optional)</span>
        <textarea
          name="body"
          rows={6}
          maxLength={LIMITS.body}
          className={FIELD}
          placeholder="What it is, why it's worth doing, links"
        />
      </label>
      <label className="block">
        From <span className="text-neutral-500">(optional)</span>
        <input name="author" maxLength={LIMITS.author} className={FIELD} placeholder="Farhan" />
      </label>
      <label className="block">
        Passcode
        <input
          type="password"
          required
          autoComplete="current-password"
          value={passcode}
          onChange={(event) => setPasscode(event.target.value)}
          className={FIELD}
        />
      </label>
      <label className="flex items-center gap-2 text-neutral-400">
        <input type="checkbox" checked={keep} onChange={(event) => setKeep(event.target.checked)} />
        Remember the passcode on this device
      </label>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={status?.kind === "busy"}
          className="rounded-md bg-white px-4 py-2 font-medium text-neutral-950 transition hover:bg-neutral-200 disabled:opacity-50"
        >
          Add idea
        </button>
        {status && (
          <p role="status" className={status.kind === "error" ? "text-amber-400" : "text-neutral-500"}>
            {status.text}
          </p>
        )}
      </div>
    </form>
  );
}
