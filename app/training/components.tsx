import type { ReactNode } from "react";
import type { PlanSlot, PlannedProblemView } from "../../lib/training-data";
import type { Bucket, PeriodStats, PlanStatus, ProblemMeta, SolvedEntry, UpsolveEntry } from "../../lib/training";
import type { MetaLookup } from "../../lib/problem-meta";
import { shortDate, shortDateFrom, weekdayName } from "../../lib/week";
import { PLATFORM_DOT, PLATFORM_TEXT, platformLabel } from "./platforms";

// ---------- small pieces ----------

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-neutral-800 bg-neutral-900/50 ${className}`}>{children}</div>;
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 className="text-lg font-semibold text-white">{children}</h2>
      {aside && <div className="text-xs text-neutral-500">{aside}</div>}
    </div>
  );
}

export function PeriodNav({
  prev,
  next,
  current,
  prevLabel,
  nextLabel,
  currentLabel,
  isCurrent,
}: {
  prev: string;
  next: string | null;
  current: string;
  prevLabel: string;
  nextLabel: string;
  currentLabel: string;
  isCurrent: boolean;
}) {
  const button =
    "inline-flex h-8 items-center rounded-lg px-3 text-sm font-medium ring-1 ring-inset ring-white/10 transition";
  return (
    <nav aria-label="Change period" className="flex flex-wrap items-center gap-2">
      <a href={prev} className={`${button} text-neutral-300 hover:bg-white/5 hover:text-white`}>
        <span aria-hidden>←&nbsp;</span>
        {prevLabel}
      </a>
      {!isCurrent && (
        <a href={current} className={`${button} text-neutral-300 hover:bg-white/5 hover:text-white`}>
          {currentLabel}
        </a>
      )}
      {next ? (
        <a href={next} className={`${button} text-neutral-300 hover:bg-white/5 hover:text-white`}>
          {nextLabel}
          <span aria-hidden>&nbsp;→</span>
        </a>
      ) : (
        <span aria-disabled className={`${button} cursor-default text-neutral-600`}>
          {nextLabel}
          <span aria-hidden>&nbsp;→</span>
        </span>
      )}
    </nav>
  );
}

export function ProblemLink({ name, url, className = "" }: { name: string; url: string | null; className?: string }) {
  return url ? (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`font-medium text-neutral-100 decoration-white/30 underline-offset-4 hover:underline ${className}`}
    >
      {name}
    </a>
  ) : (
    <span className={`font-medium text-neutral-100 ${className}`}>{name}</span>
  );
}

export function Judge({ platform }: { platform: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${PLATFORM_TEXT[platform] ?? "text-neutral-300"}`}>
      <span className={`h-2 w-2 shrink-0 rounded-full ${PLATFORM_DOT[platform] ?? "bg-neutral-500"}`} aria-hidden />
      {platformLabel(platform)}
    </span>
  );
}

function verdictText(verdict: string): string {
  const v = verdict.toLowerCase().replace(/[_-]+/g, " ");
  if (v === "wa" || v.includes("wrong answer")) return "Wrong Answer";
  if (v === "tle" || v.includes("time limit")) return "Time Limit Exceeded";
  if (v === "re" || v.includes("runtime")) return "Runtime Error";
  if (v === "ce" || v.includes("compil")) return "Compilation Error";
  if (v === "mle" || v.includes("memory limit")) return "Memory Limit Exceeded";
  if (v.includes("partial")) return "Partially Accepted";
  return v.replace(/\b\w/g, (c) => c.toUpperCase());
}

const plural = (n: number, word: string) =>
  `${n} ${n === 1 ? word : word.endsWith("y") ? `${word.slice(0, -1)}ies` : `${word}s`}`;

// `refDay` is the plan's own date; solves in another year show the year
export function StatusBadge({ status, refDay }: { status: PlanStatus; refDay: string }) {
  if (status.state === "solved") {
    const date = shortDateFrom(status.day, refDay);
    return (
      <span className="inline-flex items-baseline gap-1.5 font-medium text-emerald-400">
        <span aria-hidden>✓</span>
        {status.before ? `Solved earlier · ${date}` : `Solved ${date}`}
      </span>
    );
  }
  if (status.state === "attempted") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-amber-400" title={verdictText(status.lastVerdict)}>
        <span aria-hidden>◐</span>
        Attempted · {plural(status.attempts, "try")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-neutral-500">
      <span aria-hidden>○</span>
      Not started
    </span>
  );
}

export function ratingText(platform: string, meta: ProblemMeta | undefined): string | null {
  if (!meta) return null;
  if (meta.rating != null) return platform === "AtCoder" ? `Difficulty ${meta.rating}` : String(meta.rating);
  return meta.difficulty ?? null;
}

// ---------- plan ----------

function PlanProblems({ problems, refDay, compact = false }: { problems: PlannedProblemView[]; refDay: string; compact?: boolean }) {
  if (problems.length === 0) return null;
  if (compact) {
    return (
      <ul className="flex flex-col gap-1.5 text-sm">
        {problems.map((p, i) => (
          <li key={`${p.keys[0]}-${i}`} className="flex min-w-0 items-baseline gap-2">
            <span className="shrink-0" aria-hidden>
              {p.status.state === "solved" ? (
                <span className="text-emerald-400">✓</span>
              ) : p.status.state === "attempted" ? (
                <span className="text-amber-400">◐</span>
              ) : (
                <span className="text-neutral-600">○</span>
              )}
            </span>
            <span className="sr-only">
              {p.status.state === "solved" ? "Solved:" : p.status.state === "attempted" ? "Attempted:" : "Not started:"}
            </span>
            <ProblemLink name={p.name} url={p.url} className="min-w-0 truncate font-normal" />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-lg border border-white/10 lg:block">
        <table className="w-full table-fixed text-left text-sm">
          <colgroup>
            <col className="w-52" />
            <col />
            <col className="w-36" />
            <col className="w-36" />
            <col className="w-40" />
          </colgroup>
          <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Problem</th>
              <th className="px-4 py-2.5 font-medium">Judge</th>
              <th className="px-4 py-2.5 font-medium">Rating</th>
              <th className="px-4 py-2.5 font-medium">Topic</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {problems.map((p, i) => (
              <tr key={`${p.keys[0]}-${i}`} className="align-top transition hover:bg-white/[0.02]">
                <td className="px-4 py-2.5">
                  <StatusBadge status={p.status} refDay={refDay} />
                </td>
                <td className="px-4 py-2.5">
                  <ProblemLink name={p.name} url={p.url} />
                  {p.why && <p className="mt-0.5 text-xs text-neutral-500">{p.why}</p>}
                </td>
                <td className="px-4 py-2.5">
                  <Judge platform={p.platform} />
                </td>
                <td className="px-4 py-2.5 tabular-nums text-neutral-300">
                  {ratingText(p.platform, p.meta) ?? <span className="text-neutral-600">—</span>}
                </td>
                <td className="px-4 py-2.5 text-neutral-400">{p.topic ?? p.meta?.tags?.slice(0, 2).join(", ") ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Mobile cards */}
      <ul className="grid gap-2 sm:grid-cols-2 lg:hidden">
        {problems.map((p, i) => (
          <li key={`${p.keys[0]}-${i}`} className="rounded-lg border border-white/10 p-3 text-sm">
            <ProblemLink name={p.name} url={p.url} />
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-400">
              <Judge platform={p.platform} />
              {ratingText(p.platform, p.meta) && <span className="tabular-nums">{ratingText(p.platform, p.meta)}</span>}
              {p.topic && <span>{p.topic}</span>}
            </div>
            {p.why && <p className="mt-1 text-xs text-neutral-500">{p.why}</p>}
            <div className="mt-2 text-xs">
              <StatusBadge status={p.status} refDay={refDay} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

const NOTES_CLASS =
  "max-w-3xl text-sm leading-relaxed text-neutral-300 [&_a]:text-neutral-100 [&_a]:underline [&_a]:decoration-white/30 [&_a]:underline-offset-4 [&_blockquote]:border-l-2 [&_blockquote]:border-neutral-700 [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-white/5 [&_code]:px-1 [&_code]:text-[0.85em] [&_h1]:mt-4 [&_h1]:font-semibold [&_h1]:text-white [&_h2]:mt-4 [&_h2]:font-semibold [&_h2]:text-white [&_h3]:mt-3 [&_h3]:font-medium [&_h3]:text-white [&_li]:mt-1 [&_ol]:mt-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-2 [&_strong]:text-white [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&>*:first-child]:mt-0";

export function PlanNotes({ html }: { html: string }) {
  if (!html) return null;
  // Rendered by lib/plans.ts, which escapes raw HTML in plan files
  return <div className={NOTES_CLASS} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function PlanCard({ slot, kind }: { slot: PlanSlot; kind: "weekly" | "daily" }) {
  const noun = kind === "weekly" ? "week" : "day";
  if (slot.error) {
    return (
      <div className="rounded-lg border border-amber-900/50 bg-amber-950/30 p-4 text-sm text-amber-300">
        <p className="font-medium">The {kind} plan file could not be read.</p>
        <p className="mt-1 text-amber-400/80">
          <code>{slot.file}</code>: {slot.error}
        </p>
      </div>
    );
  }
  if (!slot.plan) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-800 p-4 text-sm text-neutral-400">
        <p>No coach plan for this {noun} yet.</p>
        <p className="mt-1 text-xs text-neutral-500">
          Add <code className="text-neutral-400">{slot.file}</code> to create one.
        </p>
      </div>
    );
  }
  const plan = slot.plan;
  const facts = [
    plan.focus && { label: "Focus", value: plan.focus },
    plan.hours != null && { label: "Planned", value: `${plan.hours} ${plan.hours === 1 ? "hour" : "hours"}` },
    plan.problems.length > 0 && { label: "Progress", value: `${plan.solvedCount} of ${plan.problems.length} solved` },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <Card className="p-4 sm:p-5">
      <h2 className="text-lg font-semibold text-white">{plan.title}</h2>
      {facts.length > 0 && (
        <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {facts.map((f) => (
            <div key={f.label} className="flex gap-1.5">
              <dt className="text-neutral-500">{f.label}</dt>
              <dd className="text-neutral-200">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {plan.problems.length > 0 && (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-neutral-800"
          role="progressbar"
          aria-label="Planned problems solved"
          aria-valuemin={0}
          aria-valuemax={plan.problems.length}
          aria-valuenow={plan.solvedCount}
        >
          <div
            className="h-full rounded-full bg-emerald-500"
            style={{ width: `${(plan.solvedCount / plan.problems.length) * 100}%` }}
          />
        </div>
      )}
      {plan.notesHtml && (
        <div className="mt-4">
          <PlanNotes html={plan.notesHtml} />
        </div>
      )}
      {plan.problems.length > 0 && (
        <div className="mt-4">
          <PlanProblems problems={plan.problems} refDay={plan.date} />
        </div>
      )}
      {plan.warnings.length > 0 && (
        <p className="mt-3 text-xs text-amber-400">
          Skipped in <code>{plan.file}</code>: {plan.warnings.join("; ")}
        </p>
      )}
    </Card>
  );
}

// ---------- progress ----------

// `format` renders a value, `formatDiff` the change between two values
function Delta({ now, before, format = String, formatDiff = format }: {
  now: number | null;
  before: number | null;
  format?: (n: number) => string;
  formatDiff?: (n: number) => string;
}) {
  if (now == null || before == null) {
    return <span className="text-neutral-500">last week: {before == null ? "—" : format(before)}</span>;
  }
  const diff = now - before;
  return (
    <>
      {diff === 0 ? (
        <span className="text-neutral-500">same as last week</span>
      ) : (
        <span className={diff > 0 ? "text-emerald-400" : "text-red-400"}>
          {diff > 0 ? "▲" : "▼"} {formatDiff(Math.abs(diff))}
        </span>
      )}
      {diff !== 0 && <span className="text-neutral-500"> · last week: {format(before)}</span>}
    </>
  );
}

const pct = (value: number | null) => (value == null ? "—" : `${Math.round(value * 100)}%`);

export function StatCards({ stats, previous, compareLabel }: { stats: PeriodStats; previous?: PeriodStats; compareLabel?: string }) {
  const cards: { label: string; value: string; note: ReactNode }[] = [
    {
      label: "Problems solved",
      value: String(stats.solved.length),
      note: previous ? (
        <Delta now={stats.solved.length} before={previous.solved.length} />
      ) : (
        <span className="text-neutral-500">{stats.newSolves} solved for the first time</span>
      ),
    },
    {
      label: "Submissions",
      value: String(stats.submissions),
      note: previous ? <Delta now={stats.submissions} before={previous.submissions} /> : <span className="text-neutral-500">all verdicts</span>,
    },
    {
      label: "Acceptance",
      value: pct(stats.acceptance),
      note: previous ? (
        <Delta
          now={stats.acceptance == null ? null : Math.round(stats.acceptance * 100)}
          before={previous.acceptance == null ? null : Math.round(previous.acceptance * 100)}
          format={(n) => `${n}%`}
          formatDiff={(n) => `${n} ${n === 1 ? "pt" : "pts"}`}
        />
      ) : (
        <span className="text-neutral-500">
          {stats.acceptedCounted} of {stats.submissionsCounted} accepted
        </span>
      ),
    },
  ];
  if (previous) {
    cards.push({
      label: "Active days",
      value: `${stats.activeDays} of 7`,
      note: <Delta now={stats.activeDays} before={previous.activeDays} />,
    });
  }
  return (
    <div className={`grid grid-cols-2 gap-3 ${cards.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {cards.map((c) => (
        <Card key={c.label} className="p-3">
          <div className="text-xs text-neutral-400">{c.label}</div>
          <p className="mt-1 text-lg font-semibold tabular-nums text-white">{c.value}</p>
          <p className="text-xs">{c.note}</p>
        </Card>
      ))}
      {compareLabel && <p className="col-span-full -mt-1 text-xs text-neutral-500">{compareLabel}</p>}
    </div>
  );
}

export function ActivityBars({ stats, today }: { stats: PeriodStats; today: string }) {
  const max = Math.max(1, ...stats.days.map((d) => d.submissions));
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">Daily activity</h3>
        <div className="flex items-center gap-3 text-xs text-neutral-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-emerald-500" aria-hidden />
            Solved
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-neutral-700" aria-hidden />
            Submissions
          </span>
        </div>
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-2 sm:gap-3">
        {stats.days.map((d) => (
          <li key={d.day} className="flex flex-col items-center gap-1.5">
            <span className="text-xs tabular-nums text-neutral-300">{d.submissions > 0 ? d.solved : ""}</span>
            <a
              href={`/day/${d.day}`}
              className="relative flex h-28 w-full max-w-12 items-end overflow-hidden rounded-md bg-neutral-800/40 transition hover:bg-neutral-800/70"
              aria-label={`${weekdayName(d.day)} ${shortDate(d.day)}: ${plural(d.solved, "problem")} solved, ${plural(d.submissions, "submission")}`}
            >
              <span className="absolute inset-x-0 bottom-0 bg-neutral-700" style={{ height: `${(d.submissions / max) * 100}%` }} />
              <span
                className="absolute inset-x-0 bottom-0 bg-emerald-500"
                style={{ height: `${(Math.min(d.solved, d.submissions) / max) * 100}%` }}
              />
            </a>
            <span className={`text-xs ${d.day === today ? "font-semibold text-white" : "text-neutral-500"}`}>
              {weekdayName(d.day)}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export function BarList({
  title,
  items,
  empty,
  note,
}: {
  title: string;
  items: { label: ReactNode; key: string; value: number; detail?: string }[];
  empty: string;
  note?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <Card className="p-4">
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-neutral-500">{empty}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          {items.map((item) => (
            <li key={item.key} className="text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-neutral-300">{item.label}</span>
                <span className="shrink-0 tabular-nums text-neutral-200">
                  {item.value}
                  {item.detail && <span className="text-neutral-500"> {item.detail}</span>}
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-neutral-800" aria-hidden>
                <div className="h-full rounded-full bg-emerald-500/80" style={{ width: `${(item.value / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="mt-3 text-xs text-neutral-500">{note}</p>}
    </Card>
  );
}

export function Breakdowns({ stats, ratings, tags }: { stats: PeriodStats; ratings: Bucket[]; tags: Bucket[] }) {
  const unrated = ratings.find((r) => r.label === "Unrated")?.count ?? 0;
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <BarList
        title="By judge"
        empty="No submissions."
        items={stats.byPlatform.map((p) => ({
          key: p.platform,
          label: <Judge platform={p.platform} />,
          value: p.solved,
          detail: `solved · ${plural(p.submissions, "sub")}`,
        }))}
      />
      <BarList
        title="By rating"
        empty="Nothing solved yet."
        items={ratings.map((r) => ({ key: r.label, label: r.label, value: r.count }))}
        note={unrated > 0 ? "Unrated: no rating published by the judge or the plan." : undefined}
      />
      <BarList
        title="By topic"
        empty={stats.solved.length ? "No topic tags for these problems." : "Nothing solved yet."}
        items={tags.map((t) => ({ key: t.label, label: t.label, value: t.count }))}
      />
    </div>
  );
}

// ---------- problem lists ----------

export function SolvedList({ solved, meta, showDay = true, empty }: { solved: SolvedEntry[]; meta: MetaLookup; showDay?: boolean; empty: string }) {
  if (solved.length === 0) return <p className="text-sm text-neutral-500">{empty}</p>;
  return (
    <ul className="divide-y divide-neutral-800 rounded-lg border border-neutral-800">
      {solved.map((s) => {
        const rating = ratingText(s.platform, meta(s.key));
        return (
          <li key={s.key} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2 text-sm">
            <ProblemLink name={s.name} url={s.url} className="min-w-0" />
            <span className="flex flex-wrap gap-x-3 text-xs text-neutral-500">
              <Judge platform={s.platform} />
              {rating && <span className="tabular-nums">{rating}</span>}
              {showDay && <span>{weekdayName(s.day)}</span>}
              <span>{s.attempts === 1 ? "first try" : `${s.attempts} tries`}</span>
              {!s.firstTime && <span className="text-neutral-400">re-solve</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function UpsolveList({ items, empty }: { items: UpsolveEntry[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-neutral-500">{empty}</p>;
  return (
    <ul className="divide-y divide-neutral-800 rounded-lg border border-neutral-800">
      {items.map((u) => (
        <li key={u.key} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2 text-sm">
          <ProblemLink name={u.name} url={u.url} className="min-w-0" />
          <span className="flex flex-wrap gap-x-3 text-xs text-neutral-500">
            <Judge platform={u.platform} />
            <span>{plural(u.attempts, "try")}</span>
            <span className="text-red-400/90">{verdictText(u.lastVerdict)}</span>
            {u.solvedLaterDay && <span className="text-emerald-400">upsolved {shortDate(u.solvedLaterDay)}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ---------- day card (weekly view) ----------

export function DayCard({ day, plan, stats, today }: { day: string; plan: PlanSlot; stats: PeriodStats; today: string }) {
  const isToday = day === today;
  const future = day > today;
  return (
    <Card className={`flex flex-col p-4 ${isToday ? "border-emerald-700/60" : ""}`}>
      <div className="flex items-baseline justify-between gap-2">
        <a href={`/day/${day}`} className="text-sm font-semibold text-white decoration-white/30 underline-offset-4 hover:underline">
          {weekdayName(day)}, {shortDate(day)}
        </a>
        {isToday ? (
          <span className="text-xs font-medium text-emerald-400">Today</span>
        ) : stats.submissions > 0 ? (
          <span className="text-xs tabular-nums text-neutral-500">
            {stats.solved.length} solved · {plural(stats.submissions, "sub")}
          </span>
        ) : null}
      </div>
      {isToday && stats.submissions > 0 && (
        <p className="mt-0.5 text-xs tabular-nums text-neutral-500">
          {stats.solved.length} solved · {plural(stats.submissions, "sub")}
        </p>
      )}

      {plan.plan ? (
        <div className="mt-3">
          <p className="text-xs text-neutral-500">
            Plan{plan.plan.problems.length > 0 && ` · ${plan.plan.solvedCount} of ${plan.plan.problems.length} solved`}
          </p>
          <p className="mt-0.5 text-sm text-neutral-200">{plan.plan.title}</p>
          {plan.plan.focus && <p className="text-xs text-neutral-400">{plan.plan.focus}</p>}
          <div className="mt-2">
            <PlanProblems problems={plan.plan.problems} refDay={plan.plan.date} compact />
          </div>
        </div>
      ) : plan.error ? (
        <p className="mt-3 text-xs text-amber-400">Plan file could not be read</p>
      ) : null}

      <div className="mt-3">
        {stats.solved.length > 0 ? (
          <>
            <p className="text-xs text-neutral-500">Solved</p>
            <ul className="mt-1 flex flex-col gap-1 text-sm">
              {stats.solved.map((s) => (
                <li key={s.key} className="flex min-w-0 items-baseline gap-2">
                  <span className={`h-1.5 w-1.5 shrink-0 translate-y-[-1px] rounded-full ${PLATFORM_DOT[s.platform] ?? "bg-neutral-500"}`} aria-hidden />
                  <ProblemLink name={s.name} url={s.url} className="min-w-0 truncate font-normal" />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-xs text-neutral-600">
            {future ? "Upcoming" : stats.submissions > 0 ? "Attempts only, nothing accepted" : "No submissions"}
          </p>
        )}
      </div>
    </Card>
  );
}
