import type { Metadata } from "next";
import Nav from "../Nav";
import { getSubmissions } from "../../lib/store";
import { getCodeforcesProblemMeta, getCodeforcesRating } from "../../lib/codeforces-live";
import {
  computeWeekStats,
  weekComparisonDelta,
  type WeekComparison,
  type WeekStats,
} from "../../lib/week-stats";
import {
  formatWeekLabel,
  parseWeekParam,
  shiftWeek,
  WEEK_TIME_ZONE,
} from "../../lib/week";
import { getWeeklyCoachSection } from "../../lib/weekly-content";
import WeekBars from "./WeekBars";
import WeekProblemLists from "./WeekProblemLists";
import CoachSection from "./CoachSection";

export const metadata: Metadata = {
  title: "Weekly Practice",
  description:
    "This week's Competitive Programming practice progress across judges, with totals, breakdowns, and upsolving list.",
};

// Match the unsolved page: refresh from Supabase at most once a minute
export const revalidate = 60;

type SearchParams = Promise<{ week?: string }>;

function deltaLabel(value: number, suffix = ""): { text: string; className: string } {
  if (value === 0) return { text: `same as last week${suffix}`, className: "text-neutral-500" };
  const arrow = value > 0 ? "↑" : "↓";
  const abs = Math.abs(value);
  return {
    text: `${arrow} ${abs}${suffix} vs last week`,
    className: value > 0 ? "text-emerald-400" : "text-rose-400",
  };
}

function StatCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: { text: string; className: string };
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3">
      <div className="text-xs uppercase tracking-wide text-neutral-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-white">{value}</div>
      {detail ? <div className={`mt-1 text-xs ${detail.className}`}>{detail.text}</div> : null}
    </div>
  );
}

function BreakdownList({ title, rows }: { title: string; rows: WeekStats["byPlatform"] }) {
  if (rows.length === 0) {
    return (
      <section>
        <h2 className="mb-2 text-sm font-semibold text-white">{title}</h2>
        <p className="text-sm text-neutral-500">No data for this week</p>
      </section>
    );
  }
  const max = Math.max(...rows.map((row) => row.count));
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-white">{title}</h2>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.label} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-2 text-sm">
            <span className="truncate text-neutral-300">{row.label}</span>
            <div className="h-2 overflow-hidden rounded bg-neutral-800">
              <div
                className="h-full rounded bg-emerald-500/80"
                style={{ width: `${max > 0 ? (row.count / max) * 100 : 0}%` }}
              />
            </div>
            <span className="text-right tabular-nums text-neutral-400">{row.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RatingGoal({
  rating,
  maxRating,
  handle,
}: {
  rating: number | null;
  maxRating: number | null;
  handle: string;
}) {
  if (rating == null) return null;
  const goal1600 = 1600;
  const goal2000 = 2000;
  const progress1600 = Math.min(100, Math.round((rating / goal1600) * 1000) / 10);
  return (
    <section className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-4">
      <h2 className="text-sm font-semibold text-white">Codeforces rating goal</h2>
      <p className="mt-1 text-sm text-neutral-400">
        <a
          href={`https://codeforces.com/profile/${encodeURIComponent(handle)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-neutral-200 underline decoration-white/20 underline-offset-4 hover:decoration-white/50"
        >
          {handle}
        </a>
        {" · "}
        <span className="tabular-nums text-white">{rating}</span>
        {maxRating != null ? (
          <span className="text-neutral-500"> (max {maxRating})</span>
        ) : null}
      </p>
      <div className="mt-3 space-y-2">
        <div>
          <div className="mb-1 flex justify-between text-xs text-neutral-500">
            <span>1600 by end of 2026</span>
            <span className="tabular-nums">{goal1600 - rating} to go</span>
          </div>
          <div className="h-2 overflow-hidden rounded bg-neutral-800">
            <div className="h-full rounded bg-sky-500/80" style={{ width: `${progress1600}%` }} />
          </div>
        </div>
        <div className="text-xs text-neutral-500">
          Stretch: <span className="tabular-nums text-neutral-300">{goal2000}</span> by Sept 2027 ·{" "}
          <span className="tabular-nums">{goal2000 - rating} to go</span>
        </div>
      </div>
    </section>
  );
}

export default async function WeekPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const monday = parseWeekParam(params.week);
  const prevMonday = shiftWeek(monday, -1);
  const nextMonday = shiftWeek(monday, 1);

  const [subs, rating, cfMeta] = await Promise.all([
    getSubmissions(),
    getCodeforcesRating(),
    getCodeforcesProblemMeta().catch((error) => {
      console.error(`Codeforces problem metadata unavailable: ${error}`);
      return new Map();
    }),
  ]);
  const stats = computeWeekStats(subs, monday, cfMeta);
  const previous = computeWeekStats(subs, prevMonday, cfMeta);
  const delta: WeekComparison = weekComparisonDelta(stats, previous);
  const coach = getWeeklyCoachSection(monday, subs);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Nav current="/week" />
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Weekly Practice</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Competitive Programming progress for the selected week (Monday–Sunday, {WEEK_TIME_ZONE})
        </p>
      </header>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <a
          href={`/week?week=${prevMonday}`}
          className="rounded-md px-2.5 py-1 text-sm text-neutral-400 transition hover:bg-white/5 hover:text-white"
        >
          ← Previous
        </a>
        <div className="text-center">
          <div className="text-sm font-medium text-white">{formatWeekLabel(monday)}</div>
          <a
            href="/week"
            className="text-xs text-neutral-500 transition hover:text-neutral-300"
          >
            Jump to current week
          </a>
        </div>
        <a
          href={`/week?week=${nextMonday}`}
          className="rounded-md px-2.5 py-1 text-sm text-neutral-400 transition hover:bg-white/5 hover:text-white"
        >
          Next →
        </a>
      </div>

      {coach ? <div className="mb-8"><CoachSection content={coach} /></div> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Problems solved"
          value={String(stats.uniqueSolved)}
          detail={deltaLabel(delta.uniqueSolved)}
        />
        <StatCard
          label="Submissions"
          value={String(stats.submissions)}
          detail={deltaLabel(delta.submissions)}
        />
        <StatCard
          label="Acceptance rate"
          value={stats.acceptanceRate == null ? "—" : `${stats.acceptanceRate}%`}
          detail={
            delta.acceptanceRate == null
              ? undefined
              : deltaLabel(delta.acceptanceRate, " pp")
          }
        />
        <StatCard
          label="Days active / streak"
          value={`${stats.daysActive} / ${stats.streak}`}
          detail={deltaLabel(delta.daysActive, " active")}
        />
      </div>

      {stats.submissions === 0 ? (
        <p className="mt-4 text-sm text-neutral-500">
          No submissions in this week yet.{" "}
          <a
            href={`/week?week=${prevMonday}`}
            className="text-neutral-300 underline decoration-white/20 underline-offset-4 hover:decoration-white/50"
          >
            View previous week
          </a>
        </p>
      ) : null}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-white">Daily activity</h2>
        <WeekBars days={stats.daily} />
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <BreakdownList title="By platform" rows={stats.byPlatform} />
        <BreakdownList title="By difficulty / rating" rows={stats.byDifficulty} />
        <BreakdownList title="By tag / topic" rows={stats.byTag} />
      </div>

      {rating ? (
        <div className="mt-8">
          <RatingGoal rating={rating.rating} maxRating={rating.maxRating} handle={rating.handle} />
        </div>
      ) : null}

      <WeekProblemLists solved={stats.solved} unsolved={stats.unsolved} />
    </main>
  );
}
