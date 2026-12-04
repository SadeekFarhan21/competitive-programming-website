import type { CoachProblemStatus, WeeklyCoachSection } from "../../lib/weekly-content";

const PLATFORM_LABELS: Record<string, string> = {
  SPOJ: "Sphere",
  UVA: "Online Judge",
};

const PLATFORM_COLORS: Record<string, string> = {
  Codeforces: "text-red-400",
  AtCoder: "text-sky-400",
  LeetCode: "text-amber-400",
  CodeChef: "text-orange-300",
  SPOJ: "text-pink-400",
  CSES: "text-lime-400",
  Kattis: "text-violet-400",
  UVA: "text-blue-400",
};

const STATUS_STYLE: Record<CoachProblemStatus, string> = {
  solved: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  attempted: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  not_started: "bg-neutral-500/10 text-neutral-400 ring-white/10",
};

const STATUS_LABEL: Record<CoachProblemStatus, string> = {
  solved: "Solved",
  attempted: "Attempted",
  not_started: "Not started",
};

function Notes({ text }: { text: string }) {
  return (
    <div className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-300">{text}</div>
  );
}

export default function CoachSection({ content }: { content: WeeklyCoachSection }) {
  const solved = content.problems.filter((problem) => problem.status === "solved").length;
  const attempted = content.problems.filter((problem) => problem.status === "attempted").length;
  const remaining = content.problems.length - solved;

  return (
    <section className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-5 sm:px-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold text-white">
          {content.title ?? "Coach set"}
        </h2>
        {content.example ? (
          <span className="rounded-md bg-violet-500/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-violet-300 ring-1 ring-inset ring-violet-500/30">
            Example
          </span>
        ) : null}
      </div>

      {content.summary ? (
        <p className="mb-3 text-sm text-neutral-400">{content.summary}</p>
      ) : null}

      {content.problems.length > 0 ? (
        <p className="mb-3 text-xs tabular-nums text-neutral-500">
          {solved} solved · {attempted} attempted · {remaining} remaining · from{" "}
          <code className="text-neutral-400">content/weekly/{content.source}</code>
        </p>
      ) : (
        <p className="mb-3 text-xs text-neutral-500">
          From <code className="text-neutral-400">content/weekly/{content.source}</code>
        </p>
      )}

      {content.problems.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Problem</th>
                <th className="py-2 pr-3 font-medium">Platform</th>
                <th className="py-2 pr-3 font-medium">Rating</th>
                <th className="py-2 font-medium">Topic</th>
              </tr>
            </thead>
            <tbody>
              {content.problems.map((problem) => {
                const platformLabel = PLATFORM_LABELS[problem.platform] ?? problem.platform;
                const name = problem.url ? (
                  <a
                    href={problem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-neutral-100 decoration-white/30 underline-offset-4 hover:underline"
                  >
                    {problem.problem}
                  </a>
                ) : (
                  <span className="font-medium text-neutral-100">{problem.problem}</span>
                );
                return (
                  <tr
                    key={`${problem.platform}:${problem.id ?? problem.problem}`}
                    className="border-b border-white/5 last:border-0"
                  >
                    <td className="py-2.5 pr-3 align-top">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs ring-1 ring-inset ${STATUS_STYLE[problem.status]}`}
                      >
                        {STATUS_LABEL[problem.status]}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 align-top">
                      {name}
                      {problem.attempts > 0 ? (
                        <div className="mt-0.5 text-xs tabular-nums text-neutral-500">
                          {problem.attempts} attempt{problem.attempts === 1 ? "" : "s"}
                        </div>
                      ) : null}
                    </td>
                    <td
                      className={`py-2.5 pr-3 align-top text-xs ${
                        PLATFORM_COLORS[problem.platform] ?? "text-neutral-400"
                      }`}
                    >
                      {platformLabel}
                    </td>
                    <td className="py-2.5 pr-3 align-top tabular-nums text-neutral-400">
                      {problem.rating ?? "—"}
                    </td>
                    <td className="py-2.5 align-top text-neutral-400">{problem.topic ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {content.notes ? (
        <div className={content.problems.length > 0 ? "mt-5 border-t border-white/10 pt-4" : undefined}>
          <h3 className="mb-2 text-sm font-semibold text-white">Coaching notes</h3>
          <Notes text={content.notes} />
        </div>
      ) : null}
    </section>
  );
}
