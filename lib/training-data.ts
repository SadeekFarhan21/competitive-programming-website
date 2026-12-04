import { getSubmissions } from "./store";
import { problemUrl } from "./problem-url";
import { problemKeys } from "./problem-key";
import { loadPlan, listPlanDates, type Plan, type PlanProblem, type PlanResult } from "./plans";
import { loadProblemMeta, type MetaLookup } from "./problem-meta";
import {
  ProblemIndex,
  periodStats,
  planStatus,
  ratingBreakdown,
  tagBreakdown,
  type Bucket,
  type PeriodStats,
  type PlanStatus,
  type ProblemMeta,
  type TrainingSub,
} from "./training";
import { addDays, dayKeyOf, todayKey, weekDays, weekStart } from "./week";

async function loadSubmissions(): Promise<{ subs: TrainingSub[]; index: ProblemIndex }> {
  const subs = (await getSubmissions()).map((s): TrainingSub => {
    const url =
      problemUrl(s) ?? (s.platform === "CSES" && s.problemId ? `https://cses.fi/problemset/task/${s.problemId}` : null);
    return {
      platform: s.platform,
      epoch: s.epoch,
      problem: s.problem,
      verdict: s.verdict,
      ac: s.ac,
      url,
      keys: problemKeys({ platform: s.platform, name: s.problem, url, id: s.problemId }),
      day: dayKeyOf(s.epoch),
    };
  });
  return { subs, index: new ProblemIndex(subs) };
}

export type PlannedProblemView = PlanProblem & { status: PlanStatus; meta: ProblemMeta | undefined };

export type PlanView = Omit<Plan, "problems"> & { problems: PlannedProblemView[]; solvedCount: number };

export type PlanSlot = { file: string; error: string | null; plan: PlanView | null };

function planView(result: PlanResult, index: ProblemIndex, periodStart: string, meta: MetaLookup): PlanSlot {
  if (!result.plan) return { file: result.file, error: result.error, plan: null };
  const problems = result.plan.problems.map((p) => ({
    ...p,
    status: planStatus(index, p.keys, periodStart),
    meta: meta(p.keys[0]),
  }));
  return {
    file: result.file,
    error: result.error,
    plan: { ...result.plan, problems, solvedCount: problems.filter((p) => p.status.state === "solved").length },
  };
}

function aliasesFor(index: ProblemIndex, keys: string[]) {
  return keys.map((key) => ({ key, aliases: index.problems.get(key)?.aliases ?? [] }));
}

export type WeekDayView = { day: string; plan: PlanSlot; stats: PeriodStats };

export type WeekView = {
  monday: string;
  today: string;
  currentMonday: string;
  prevMonday: string;
  nextMonday: string | null;
  plan: PlanSlot;
  stats: PeriodStats;
  previous: PeriodStats;
  ratings: Bucket[];
  tags: Bucket[];
  days: WeekDayView[];
  meta: MetaLookup;
};

export async function getWeekView(monday: string): Promise<WeekView> {
  const { subs, index } = await loadSubmissions();
  const today = todayKey();
  const currentMonday = weekStart(today);
  const sunday = addDays(monday, 6);
  const stats = periodStats(subs, index, monday, sunday);
  const previous = periodStats(subs, index, addDays(monday, -7), addDays(monday, -1));

  const weekly = loadPlan("weekly", monday);
  const dailies = weekDays(monday).map((day) => ({ day, result: loadPlan("daily", day) }));
  const planProblems = [weekly, ...dailies.map((d) => d.result)].flatMap((r) => r.plan?.problems ?? []);
  const shownKeys = [...stats.solved.map((s) => s.key), ...stats.upsolve.map((u) => u.key)];
  const meta = await loadProblemMeta(aliasesFor(index, shownKeys), planProblems);

  const nextMonday = addDays(monday, 7);
  const hasLaterPlan = listPlanDates("weekly").some((d) => d >= nextMonday) || listPlanDates("daily").some((d) => d >= nextMonday);

  return {
    monday,
    today,
    currentMonday,
    prevMonday: addDays(monday, -7),
    nextMonday: nextMonday <= currentMonday || hasLaterPlan ? nextMonday : null,
    plan: planView(weekly, index, monday, meta),
    stats,
    previous,
    ratings: ratingBreakdown(stats.solved, meta),
    tags: tagBreakdown(stats.solved, meta),
    days: dailies.map(({ day, result }) => ({
      day,
      plan: planView(result, index, day, meta),
      stats: periodStats(subs, index, day, day),
    })),
    meta,
  };
}

export type DayView = {
  day: string;
  today: string;
  prevDay: string;
  nextDay: string | null;
  plan: PlanSlot;
  weeklyPlanTitle: string | null;
  stats: PeriodStats;
  meta: MetaLookup;
};

export async function getDayView(day: string): Promise<DayView> {
  const { subs, index } = await loadSubmissions();
  const today = todayKey();
  const result = loadPlan("daily", day);
  const stats = periodStats(subs, index, day, day);
  const shownKeys = [...stats.solved.map((s) => s.key), ...stats.upsolve.map((u) => u.key)];
  const meta = await loadProblemMeta(aliasesFor(index, shownKeys), result.plan?.problems ?? []);
  const nextDay = addDays(day, 1);
  const hasLaterPlan = listPlanDates("daily").some((d) => d >= nextDay);
  return {
    day,
    today,
    prevDay: addDays(day, -1),
    nextDay: nextDay <= today || hasLaterPlan ? nextDay : null,
    plan: planView(result, index, day, meta),
    weeklyPlanTitle: loadPlan("weekly", weekStart(day)).plan?.title ?? null,
    stats,
    meta,
  };
}
