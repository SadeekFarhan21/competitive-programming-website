import fs from "node:fs";
import path from "node:path";
import type { StoredSub } from "./store";
import { problemUrl } from "./problem-url";

export type CoachProblemStatus = "solved" | "attempted" | "not_started";

export type CoachProblem = {
  platform: string;
  /** Display name; also used to match submissions when `id` is omitted. */
  problem: string;
  /** Optional stable id used for matching (e.g. `1515B`, `abc272_c`, LeetCode title). */
  id?: string;
  url?: string | null;
  rating?: string | number | null;
  topic?: string | null;
};

export type WeeklyCoachContent = {
  /** Monday of the week (YYYY-MM-DD, America/New_York). Must match the filename. */
  week: string;
  /** When true, the page shows an "Example" badge so sample posts are obvious. */
  example?: boolean;
  title?: string;
  /** Short progress blurb shown near the top of the coach section. */
  summary?: string;
  /** Longer coaching notes (plain text; newlines preserved). */
  notes?: string;
  problems?: CoachProblem[];
};

export type CoachProblemWithStatus = CoachProblem & {
  url: string | null;
  status: CoachProblemStatus;
  attempts: number;
};

export type WeeklyCoachSection = {
  week: string;
  example: boolean;
  title: string | null;
  summary: string | null;
  notes: string | null;
  problems: CoachProblemWithStatus[];
  source: string;
};

const CONTENT_DIR = path.join(process.cwd(), "content", "weekly");

const PLATFORMS = new Set([
  "Codeforces",
  "AtCoder",
  "LeetCode",
  "CodeChef",
  "SPOJ",
  "CSES",
  "Kattis",
  "UVA",
]);

function normalizePlatform(value: string): string {
  const trimmed = value.trim();
  const match = [...PLATFORMS].find((platform) => platform.toLowerCase() === trimmed.toLowerCase());
  if (match) return match;
  if (/^spoj$/i.test(trimmed) || /^sphere$/i.test(trimmed)) return "SPOJ";
  if (/^uva$/i.test(trimmed) || /^online judge$/i.test(trimmed)) return "UVA";
  return trimmed;
}

function normalizeTitle(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}

function codeforcesKey(value: string): string | null {
  const match = value.trim().match(/^(\d+)\s*([A-Za-z]\d*)\b/);
  return match ? `${match[1]}${match[2].toUpperCase()}` : null;
}

function matchKeys(platform: string, problem: string, id?: string): string[] {
  const keys = new Set<string>();
  const add = (value: string | null | undefined) => {
    if (!value) return;
    keys.add(`${platform}:${normalizeTitle(value)}`);
  };
  add(problem);
  add(id);
  if (platform === "Codeforces") {
    add(codeforcesKey(problem));
    add(id ? codeforcesKey(id) : null);
  }
  if (platform === "AtCoder") {
    add(problem.toLowerCase());
    add(id?.toLowerCase());
  }
  if (platform === "CodeChef") {
    add(problem.toUpperCase());
    add(id?.toUpperCase());
  }
  return [...keys];
}

type AttemptInfo = { solved: boolean; attempts: number };

function buildAttemptIndex(subs: StoredSub[]): Map<string, AttemptInfo> {
  const byKey = new Map<string, AttemptInfo>();
  const bump = (key: string, ac: boolean) => {
    const entry = byKey.get(key) ?? { solved: false, attempts: 0 };
    entry.attempts += 1;
    entry.solved ||= ac;
    byKey.set(key, entry);
  };

  for (const sub of subs) {
    for (const key of matchKeys(sub.platform, sub.problem, sub.problemId)) {
      bump(key, sub.ac === true);
    }
  }
  return byKey;
}

function lookupAttempt(
  index: Map<string, AttemptInfo>,
  platform: string,
  problem: CoachProblem
): AttemptInfo {
  for (const key of matchKeys(platform, problem.problem, problem.id)) {
    const hit = index.get(key);
    if (hit) return hit;
  }
  return { solved: false, attempts: 0 };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value != null && !Array.isArray(value);
}

function parseCoachProblem(value: unknown, index: number): CoachProblem {
  if (!isRecord(value)) throw new Error(`problems[${index}] must be an object`);
  const platform = typeof value.platform === "string" ? normalizePlatform(value.platform) : "";
  const problem = typeof value.problem === "string" ? value.problem.trim() : "";
  if (!platform || !problem) {
    throw new Error(`problems[${index}] requires platform and problem`);
  }
  return {
    platform,
    problem,
    ...(typeof value.id === "string" && value.id.trim() ? { id: value.id.trim() } : {}),
    ...(typeof value.url === "string" ? { url: value.url } : {}),
    ...(typeof value.rating === "string" || typeof value.rating === "number"
      ? { rating: value.rating }
      : {}),
    ...(typeof value.topic === "string" ? { topic: value.topic } : {}),
  };
}

export function parseWeeklyCoachContent(raw: unknown, expectedWeek?: string): WeeklyCoachContent {
  if (!isRecord(raw)) throw new Error("weekly content must be a JSON object");
  const week = typeof raw.week === "string" ? raw.week.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) {
    throw new Error('weekly content requires "week" as YYYY-MM-DD (Monday)');
  }
  if (expectedWeek && week !== expectedWeek) {
    throw new Error(`week field ${week} does not match filename ${expectedWeek}`);
  }
  const problems = Array.isArray(raw.problems)
    ? raw.problems.map((problem, index) => parseCoachProblem(problem, index))
    : [];
  return {
    week,
    example: raw.example === true,
    ...(typeof raw.title === "string" ? { title: raw.title } : {}),
    ...(typeof raw.summary === "string" ? { summary: raw.summary } : {}),
    ...(typeof raw.notes === "string" ? { notes: raw.notes } : {}),
    problems,
  };
}

export function loadWeeklyCoachContent(monday: string): WeeklyCoachContent | null {
  const file = path.join(CONTENT_DIR, `${monday}.json`);
  if (!fs.existsSync(file)) return null;
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
  return parseWeeklyCoachContent(raw, monday);
}

export function attachCoachStatuses(
  content: WeeklyCoachContent,
  subs: StoredSub[],
  source = `${content.week}.json`
): WeeklyCoachSection {
  const index = buildAttemptIndex(subs);
  const problems = (content.problems ?? []).map((problem) => {
    const attempt = lookupAttempt(index, problem.platform, problem);
    const status: CoachProblemStatus = attempt.solved
      ? "solved"
      : attempt.attempts > 0
        ? "attempted"
        : "not_started";
    const url =
      problem.url ??
      problemUrl({
        platform: problem.platform as StoredSub["platform"],
        problem: problem.problem,
        url: undefined,
      });
    return {
      ...problem,
      url,
      status,
      attempts: attempt.attempts,
    };
  });

  return {
    week: content.week,
    example: content.example === true,
    title: content.title?.trim() || null,
    summary: content.summary?.trim() || null,
    notes: content.notes?.trim() || null,
    problems,
    source,
  };
}

export function getWeeklyCoachSection(
  monday: string,
  subs: StoredSub[]
): WeeklyCoachSection | null {
  const content = loadWeeklyCoachContent(monday);
  if (!content) return null;
  return attachCoachStatuses(content, subs, `${monday}.json`);
}
