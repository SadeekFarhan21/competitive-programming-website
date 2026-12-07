import type { ReactNode } from "react";
import type { Idea } from "../lib/ideas";

// The ideas on /ideas, newest first. Ideas are plain text: line breaks are
// kept and bare URLs become links; nothing in them is read as HTML.

const URL_PATTERN = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/g;

function linkify(text: string): ReactNode[] {
  return text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-neutral-100 underline decoration-white/30 underline-offset-4"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "America/New_York",
});

export default function IdeaList({ ideas }: { ideas: Idea[] }) {
  return (
    <ol className="max-w-3xl divide-y divide-neutral-800 border-y border-neutral-800">
      {ideas.map((idea) => (
        <li key={idea.id} id={`idea-${idea.id}`} className="py-4">
          <h2 className="font-semibold text-white">{idea.title}</h2>
          <p className="mt-0.5 text-xs text-neutral-500">
            <time dateTime={idea.created_at}>{dateFormat.format(new Date(idea.created_at))}</time>
            {" · "}
            {idea.author}
          </p>
          {idea.body && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-neutral-300">
              {linkify(idea.body)}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
