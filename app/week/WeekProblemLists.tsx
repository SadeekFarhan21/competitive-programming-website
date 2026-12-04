import {
  PLATFORM_COLORS,
  PLATFORM_LABELS,
  standardVerdict,
  verdictColor,
} from "../../lib/judge-display";
import type { WeekProblem } from "../../lib/week-stats";

function formatWhen(epoch: number): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(epoch * 1000));
}

function ProblemRow({ problem, mode }: { problem: WeekProblem; mode: "solved" | "unsolved" }) {
  const platformLabel = PLATFORM_LABELS[problem.platform] ?? problem.platform;
  const when = formatWhen(mode === "solved" ? (problem.solvedEpoch ?? problem.lastEpoch) : problem.lastEpoch);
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
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-white/5 py-2.5 text-sm last:border-0">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs ${PLATFORM_COLORS[problem.platform] ?? "text-neutral-400"}`}>
            {platformLabel}
          </span>
          {name}
        </div>
        <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-neutral-500">
          <span className="tabular-nums">{when}</span>
          <span>{problem.attempts} attempt{problem.attempts === 1 ? "" : "s"}</span>
          {problem.difficulty ? <span>{problem.difficulty}</span> : null}
          {mode === "unsolved" ? (
            <span className={verdictColor(standardVerdict(problem.lastVerdict, problem.platform))}>
              {standardVerdict(problem.lastVerdict, problem.platform)}
            </span>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export default function WeekProblemLists({
  solved,
  unsolved,
}: {
  solved: WeekProblem[];
  unsolved: WeekProblem[];
}) {
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <section>
        <h2 className="mb-2 text-lg font-semibold text-white">
          Solved this week
          <span className="ml-2 text-sm font-normal tabular-nums text-neutral-500">
            {solved.length}
          </span>
        </h2>
        {solved.length === 0 ? (
          <p className="text-sm text-neutral-500">No accepted problems in this week yet</p>
        ) : (
          <ul className="rounded-lg border border-white/10 bg-white/[0.03] px-4">
            {solved.map((problem) => (
              <ProblemRow
                key={`${problem.platform}:${problem.problem}`}
                problem={problem}
                mode="solved"
              />
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-2 text-lg font-semibold text-white">
          Attempted, not solved
          <span className="ml-2 text-sm font-normal tabular-nums text-neutral-500">
            {unsolved.length}
          </span>
        </h2>
        <p className="mb-2 text-xs text-neutral-500">Good candidates for upsolving</p>
        {unsolved.length === 0 ? (
          <p className="text-sm text-neutral-500">Every attempted problem was solved</p>
        ) : (
          <ul className="rounded-lg border border-white/10 bg-white/[0.03] px-4">
            {unsolved.map((problem) => (
              <ProblemRow
                key={`${problem.platform}:${problem.problem}`}
                problem={problem}
                mode="unsolved"
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
