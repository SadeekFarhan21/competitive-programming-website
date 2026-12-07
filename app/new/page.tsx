import type { Metadata } from "next";
import Nav from "../Nav";
import IdeaForm from "./IdeaForm";

export const metadata: Metadata = {
  title: "New idea",
  description: "Add an idea for this site.",
};

export default function NewIdeaPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Nav current="/new" />
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">New idea</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Saved ideas show up on{" "}
          <a href="/ideas" className="text-neutral-100 underline decoration-white/30 underline-offset-4">
            Ideas
          </a>
          .
        </p>
      </header>
      <IdeaForm site="algo" />
    </main>
  );
}
