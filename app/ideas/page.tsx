import type { Metadata } from "next";
import Nav from "../Nav";
import IdeaList from "../IdeaList";
import { listIdeas } from "../../lib/ideas";

export const metadata: Metadata = {
  title: "Ideas",
  description: "Ideas for this site from me and my agents, newest first.",
};

// Read on every visit, so an idea shows up as soon as /new saves it
export const dynamic = "force-dynamic";

export default async function IdeasPage() {
  const { ideas, error } = await listIdeas("algo");
  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Nav current="/ideas" />
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Ideas</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Ideas from me and my agents, newest first.{" "}
          <a href="/new" className="text-neutral-100 underline decoration-white/30 underline-offset-4">
            Add one
          </a>
        </p>
      </header>
      {error ? (
        <p className="max-w-3xl rounded-lg border border-amber-900/50 bg-amber-950/30 p-4 text-sm text-amber-300">
          {error}
        </p>
      ) : ideas.length === 0 ? (
        <p className="max-w-3xl rounded-lg border border-dashed border-neutral-800 p-4 text-sm text-neutral-400">
          No ideas yet.
        </p>
      ) : (
        <IdeaList ideas={ideas} />
      )}
    </main>
  );
}
