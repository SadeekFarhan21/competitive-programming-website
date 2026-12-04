import { youkn0wwho } from "./youkn0wwho";
import { problemUrl } from "./problem-url";
import {
  dateKeyInZone,
  weekDates,
  weekEpochRange,
  WEEK_TIME_ZONE,
} from "./week";
import {
  getCodeforcesProblemMeta,
  lookupCodeforcesMeta,
  type CodeforcesProblemMeta,
} from "./codeforces-live";
import type { StoredSub } from "./store";

export type WeekProblem = {
  platform: StoredSub["platform"];
  problem: string;
  url: string | null;
  attempts: number;
  firstEpoch: number;
  lastEpoch: number;
  solved: boolean;
  solvedEpoch: number | null;
  lastVerdict: string;
  difficulty: string | null;
  tags: string[];
};

export type CountRow = { label: string; count: number };

export type WeekStats = {
  monday: string;
  dates: string[];
  timeZone: string;
  submissions: number;
  acceptedSubmissions: number;
  uniqueSolved: number;
  acceptanceRate: number | null;
  daysActive: number;
  streak: number;
  byPlatform: CountRow[];
  byDifficulty: CountRow[];
  byTag: CountRow[];
  daily: Array<{ date: string; submissions: number; solved: number }>;
  solved: WeekProblem[];
  unsolved: WeekProblem[];
};

export type WeekComparison = {
  uniqueSolved: number;
  submissions: number;
  acceptanceRate: number | null;
  daysActive: number;
};

const PLATFORM_ORDER: StoredSub["platform"][] = [
  "Codeforces",
  "AtCoder",
  "LeetCode",
  "CodeChef",
  "CSES",
  "Kattis",
  "UVA",
  "SPOJ",
];

const TOPIC_DIFFICULTY: Record<number, string> = {
  1: "Easy",
  2: "Medium",
  3: "Hard",
  4: "Very Hard",
};

type TopicProblem = (typeof youkn0wwho.problems)[number];

function normalizeTitle(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}

function buildYouKn0wWhoIndexes() {
  const byCodeforces = new Map<string, TopicProblem>();
  const byAtCoder = new Map<string, TopicProblem>();
  const byLeetCodeTitle = new Map<string, TopicProblem>();
  const byCodeChef = new Map<string, TopicProblem>();
  const byKattisTitle = new Map<string, TopicProblem>();
  const byCses = new Map<string, TopicProblem>();

  for (const problem of youkn0wwho.problems) {
    if (problem.judge === "Codeforces") {
      const id = problem.id.replace(/^codeforces_/i, "").toUpperCase();
      byCodeforces.set(id, problem);
    } else if (problem.judge === "AtCoder") {
      const id = problem.id.replace(/^atcoder_/i, "").toLowerCase();
      byAtCoder.set(id, problem);
      byAtCoder.set(problem.id.replace(/^atcoder_/i, "").toLowerCase(), problem);
    } else if (problem.judge === "LeetCode") {
      byLeetCodeTitle.set(normalizeTitle(problem.title), problem);
    } else if (problem.judge === "CodeChef") {
      byCodeChef.set(problem.id.replace(/^codechef_/i, "").toUpperCase(), problem);
    } else if (problem.judge === "Kattis") {
      byKattisTitle.set(normalizeTitle(problem.title), problem);
    } else if (problem.judge === "CSES") {
      const id = problem.id.replace(/^cses_/i, "");
      byCses.set(id, problem);
    }
  }

  return { byCodeforces, byAtCoder, byLeetCodeTitle, byCodeChef, byKattisTitle, byCses };
}

const topicIndexes = buildYouKn0wWhoIndexes();

function topicLabel(slug: string): string {
  return youkn0wwho.topics[slug]?.title ?? slug.replace(/_/g, " ");
}

function ratingBand(rating: number): string {
  const low = Math.floor(rating / 200) * 200;
  return `${low}–${low + 199}`;
}

function atCoderLetter(problem: string): string | null {
  const match = problem.trim().match(/_([a-z])\d*$/i) ?? problem.trim().match(/([a-z])$/i);
  return match ? match[1].toUpperCase() : null;
}

function lookupTopicProblem(sub: Pick<StoredSub, "platform" | "problem">): TopicProblem | null {
  switch (sub.platform) {
    case "Codeforces": {
      const match = sub.problem.match(/^(\d+)\s*([A-Za-z]\d*)\b/);
      if (!match) return null;
      return topicIndexes.byCodeforces.get(`${match[1]}${match[2]}`.toUpperCase()) ?? null;
    }
    case "AtCoder":
      return topicIndexes.byAtCoder.get(sub.problem.toLowerCase()) ?? null;
    case "LeetCode":
      return topicIndexes.byLeetCodeTitle.get(normalizeTitle(sub.problem)) ?? null;
    case "CodeChef":
      return topicIndexes.byCodeChef.get(sub.problem.toUpperCase()) ?? null;
    case "Kattis":
      return topicIndexes.byKattisTitle.get(normalizeTitle(sub.problem)) ?? null;
    case "CSES": {
      const id = sub.problem.match(/\b(\d{3,5})\b/)?.[1];
      return id ? topicIndexes.byCses.get(id) ?? null : null;
    }
    default:
      return null;
  }
}

function enrichProblem(
  sub: Pick<StoredSub, "platform" | "problem">,
  cfMeta: Map<string, CodeforcesProblemMeta>
): { difficulty: string | null; tags: string[] } {
  const topic = lookupTopicProblem(sub);
  const tags = new Set<string>();

  if (sub.platform === "Codeforces") {
    const meta = lookupCodeforcesMeta(sub.problem, cfMeta);
    for (const tag of meta?.tags ?? []) tags.add(tag);
    if (meta?.rating != null) {
      for (const slug of topic?.topics ?? []) tags.add(topicLabel(slug));
      return { difficulty: ratingBand(meta.rating), tags: [...tags] };
    }
  }

  if (sub.platform === "AtCoder") {
    const letter = atCoderLetter(sub.problem);
    for (const slug of topic?.topics ?? []) tags.add(topicLabel(slug));
    return { difficulty: letter ? `AtCoder ${letter}` : null, tags: [...tags] };
  }

  if (sub.platform === "LeetCode") {
    for (const slug of topic?.topics ?? []) tags.add(topicLabel(slug));
    const difficulty =
      topic?.difficulty != null ? TOPIC_DIFFICULTY[topic.difficulty] ?? null : null;
    return { difficulty: difficulty ? `LeetCode ${difficulty}` : null, tags: [...tags] };
  }

  for (const slug of topic?.topics ?? []) tags.add(topicLabel(slug));
  if (topic?.difficulty != null) {
    return {
      difficulty: TOPIC_DIFFICULTY[topic.difficulty] ?? null,
      tags: [...tags],
    };
  }
  return { difficulty: null, tags: [...tags] };
}

function countMapToRows(counts: Map<string, number>, limit?: number): CountRow[] {
  const rows = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  return limit != null ? rows.slice(0, limit) : rows;
}

function buildProblemMap(
  weekSubs: StoredSub[],
  cfMeta: Map<string, CodeforcesProblemMeta>
): Map<string, WeekProblem> {
  const byProblem = new Map<string, WeekProblem>();
  for (const sub of weekSubs) {
    const key = `${sub.platform}:${sub.problem}`;
    const existing = byProblem.get(key);
    if (!existing) {
      const enriched = enrichProblem(sub, cfMeta);
      byProblem.set(key, {
        platform: sub.platform,
        problem: sub.problem,
        url: problemUrl(sub),
        attempts: 1,
        firstEpoch: sub.epoch,
        lastEpoch: sub.epoch,
        solved: sub.ac === true,
        solvedEpoch: sub.ac === true ? sub.epoch : null,
        lastVerdict: sub.verdict,
        difficulty: enriched.difficulty,
        tags: enriched.tags,
      });
      continue;
    }
    existing.attempts += 1;
    existing.firstEpoch = Math.min(existing.firstEpoch, sub.epoch);
    if (sub.epoch >= existing.lastEpoch) {
      existing.lastEpoch = sub.epoch;
      existing.lastVerdict = sub.verdict;
    }
    if (sub.url) existing.url = sub.url;
    if (sub.ac === true) {
      existing.solved = true;
      if (existing.solvedEpoch == null || sub.epoch < existing.solvedEpoch) {
        existing.solvedEpoch = sub.epoch;
      }
    }
  }
  return byProblem;
}

export function computeWeekStats(
  allSubs: StoredSub[],
  monday: string,
  cfMeta: Map<string, CodeforcesProblemMeta> = new Map(),
  timeZone = WEEK_TIME_ZONE
): WeekStats {
  const { startEpoch, endEpoch } = weekEpochRange(monday, timeZone);
  const dates = weekDates(monday, timeZone);
  const weekSubs = allSubs
    .filter((sub) => sub.epoch >= startEpoch && sub.epoch < endEpoch)
    .sort((a, b) => a.epoch - b.epoch);

  const problems = buildProblemMap(weekSubs, cfMeta);
  const solved = [...problems.values()]
    .filter((problem) => problem.solved)
    .sort((a, b) => (b.solvedEpoch ?? b.lastEpoch) - (a.solvedEpoch ?? a.lastEpoch));
  const unsolved = [...problems.values()]
    .filter((problem) => !problem.solved)
    .sort((a, b) => b.lastEpoch - a.lastEpoch);

  const byPlatform = new Map<string, number>();
  const byDifficulty = new Map<string, number>();
  const byTag = new Map<string, number>();
  for (const problem of solved) {
    byPlatform.set(problem.platform, (byPlatform.get(problem.platform) ?? 0) + 1);
    if (problem.difficulty) {
      byDifficulty.set(problem.difficulty, (byDifficulty.get(problem.difficulty) ?? 0) + 1);
    }
    for (const tag of problem.tags) {
      byTag.set(tag, (byTag.get(tag) ?? 0) + 1);
    }
  }

  const dailyMap = new Map(dates.map((date) => [date, { date, submissions: 0, solved: 0 }]));
  const solvedKeysByDay = new Map<string, Set<string>>();
  for (const sub of weekSubs) {
    const day = dateKeyInZone(sub.epoch, timeZone);
    const bucket = dailyMap.get(day);
    if (!bucket) continue;
    bucket.submissions += 1;
  }
  for (const problem of solved) {
    if (problem.solvedEpoch == null) continue;
    const day = dateKeyInZone(problem.solvedEpoch, timeZone);
    const bucket = dailyMap.get(day);
    if (!bucket) continue;
    const seen = solvedKeysByDay.get(day) ?? new Set();
    const key = `${problem.platform}:${problem.problem}`;
    if (seen.has(key)) continue;
    seen.add(key);
    solvedKeysByDay.set(day, seen);
    bucket.solved += 1;
  }

  const daily = dates.map((date) => dailyMap.get(date)!);
  const daysActive = daily.filter((day) => day.submissions > 0).length;

  // Longest contiguous run of active days inside this week.
  let streak = 0;
  let run = 0;
  for (const day of daily) {
    if (day.submissions > 0) {
      run += 1;
      streak = Math.max(streak, run);
    } else {
      run = 0;
    }
  }

  const uniqueSolved = solved.length;
  const submissions = weekSubs.length;
  // Acceptance rate: unique solved / distinct problems attempted in the week
  const acceptanceRate =
    problems.size > 0 ? Math.round((uniqueSolved / problems.size) * 1000) / 10 : null;

  const platformRows = PLATFORM_ORDER.filter((platform) => byPlatform.has(platform)).map(
    (platform) => ({ label: platform === "SPOJ" ? "Sphere" : platform === "UVA" ? "Online Judge" : platform, count: byPlatform.get(platform)! })
  );
  for (const [label, count] of byPlatform) {
    if (!PLATFORM_ORDER.includes(label as StoredSub["platform"])) {
      platformRows.push({ label, count });
    }
  }

  return {
    monday,
    dates,
    timeZone,
    submissions,
    acceptedSubmissions: weekSubs.filter((sub) => sub.ac === true).length,
    uniqueSolved,
    acceptanceRate,
    daysActive,
    streak,
    byPlatform: platformRows,
    byDifficulty: countMapToRows(byDifficulty),
    byTag: countMapToRows(byTag, 12),
    daily,
    solved,
    unsolved,
  };
}

export function weekComparisonDelta(current: WeekStats, previous: WeekStats): WeekComparison {
  return {
    uniqueSolved: current.uniqueSolved - previous.uniqueSolved,
    submissions: current.submissions - previous.submissions,
    acceptanceRate:
      current.acceptanceRate == null || previous.acceptanceRate == null
        ? null
        : Math.round((current.acceptanceRate - previous.acceptanceRate) * 10) / 10,
    daysActive: current.daysActive - previous.daysActive,
  };
}

export async function buildWeekStats(allSubs: StoredSub[], monday: string): Promise<WeekStats> {
  let cfMeta = new Map<string, CodeforcesProblemMeta>();
  try {
    cfMeta = await getCodeforcesProblemMeta();
  } catch (error) {
    console.error(`Codeforces problem metadata unavailable: ${error}`);
  }
  return computeWeekStats(allSubs, monday, cfMeta);
}
