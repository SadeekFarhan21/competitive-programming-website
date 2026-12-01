// Weekly/daily progress numbers for the training pages, computed from the
// submission log. Pure functions over pre-keyed submissions (see
// lib/training-data.ts), with no runtime imports so tests can load this file directly.

export type TrainingSub = {
  platform: string;
  epoch: number;
  problem: string;
  verdict: string;
  ac: boolean | null;
  url: string | null;
  // Canonical problem keys, most specific first (lib/problem-key.ts)
  keys: string[];
  // "YYYY-MM-DD" in the training time zone
  day: string;
};

export type ProblemSummary = {
  key: string;
  platform: string;
  name: string;
  url: string | null;
  attempts: number;
  firstAcEpoch: number | null;
  firstAcDay: string | null;
  lastEpoch: number;
  lastDay: string;
  lastVerdict: string;
  // Every key this problem is known by
  aliases: string[];
};

// All-time view of every problem with at least one submission
export class ProblemIndex {
  readonly problems = new Map<string, ProblemSummary>();
  private readonly aliases = new Map<string, string>();

  constructor(subs: TrainingSub[]) {
    for (const sub of [...subs].sort((a, b) => a.epoch - b.epoch)) {
      const key = this.keyOf(sub);
      let problem = this.problems.get(key);
      if (!problem) {
        problem = {
          key,
          platform: sub.platform,
          name: sub.problem,
          url: sub.url,
          attempts: 0,
          firstAcEpoch: null,
          firstAcDay: null,
          lastEpoch: sub.epoch,
          lastDay: sub.day,
          lastVerdict: sub.verdict,
          aliases: [],
        };
        this.problems.set(key, problem);
      }
      for (const alias of sub.keys) {
        if (!this.aliases.has(alias)) this.aliases.set(alias, key);
        if (!problem.aliases.includes(alias)) problem.aliases.push(alias);
      }
      problem.attempts++;
      problem.url ??= sub.url;
      problem.lastEpoch = sub.epoch;
      problem.lastDay = sub.day;
      problem.lastVerdict = sub.verdict;
      if (sub.ac === true && problem.firstAcEpoch == null) {
        problem.firstAcEpoch = sub.epoch;
        problem.firstAcDay = sub.day;
      }
    }
  }

  // The key this submission is grouped under (shared by every copy of the problem)
  keyOf(sub: Pick<TrainingSub, "keys" | "platform" | "problem">): string {
    for (const alias of sub.keys) {
      const key = this.aliases.get(alias);
      if (key) return key;
    }
    return sub.keys[0] ?? `${sub.platform.toLowerCase()}:title:${sub.problem.toLowerCase()}`;
  }

  find(keys: string[]): ProblemSummary | null {
    for (const alias of keys) {
      const key = this.aliases.get(alias);
      if (key) return this.problems.get(key) ?? null;
    }
    return null;
  }
}

export type PlanStatus =
  | { state: "solved"; day: string; before: boolean; attempts: number }
  | { state: "attempted"; attempts: number; lastVerdict: string; lastDay: string }
  | { state: "not-started" };

// Live status of a planned problem. `periodStart` marks solves before the plan's
// period as "solved earlier" rather than progress made during it.
export function planStatus(index: ProblemIndex, keys: string[], periodStart: string): PlanStatus {
  const problem = index.find(keys);
  if (!problem) return { state: "not-started" };
  if (problem.firstAcDay != null) {
    return {
      state: "solved",
      day: problem.firstAcDay,
      before: problem.firstAcDay < periodStart,
      attempts: problem.attempts,
    };
  }
  return {
    state: "attempted",
    attempts: problem.attempts,
    lastVerdict: problem.lastVerdict,
    lastDay: problem.lastDay,
  };
}

export type SolvedEntry = {
  key: string;
  platform: string;
  name: string;
  url: string | null;
  day: string;
  epoch: number;
  // Submissions to it within the period, up to and including the accepted one
  attempts: number;
  // First accepted submission ever, rather than a re-solve
  firstTime: boolean;
};

export type UpsolveEntry = {
  key: string;
  platform: string;
  name: string;
  url: string | null;
  attempts: number;
  lastVerdict: string;
  lastDay: string;
  // Accepted after the period ended
  solvedLaterDay: string | null;
};

export type DayActivity = { day: string; submissions: number; solved: number };

export type PlatformActivity = { platform: string; solved: number; submissions: number };

export type PeriodStats = {
  from: string;
  to: string;
  submissions: number;
  solved: SolvedEntry[];
  newSolves: number;
  // Accepted share of submissions, ignoring re-submits to problems already accepted
  acceptance: number | null;
  acceptedCounted: number;
  submissionsCounted: number;
  activeDays: number;
  days: DayActivity[];
  byPlatform: PlatformActivity[];
  upsolve: UpsolveEntry[];
};

function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let t = Date.parse(from + "T00:00:00Z"); t <= Date.parse(to + "T00:00:00Z"); t += 86_400_000) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
}

// Stats for the inclusive day range [from, to]
export function periodStats(subs: TrainingSub[], index: ProblemIndex, from: string, to: string): PeriodStats {
  const inRange = subs.filter((s) => s.day >= from && s.day <= to).sort((a, b) => a.epoch - b.epoch);

  const solved = new Map<string, SolvedEntry>();
  const tries = new Map<string, number>();
  const attempted = new Map<string, UpsolveEntry>();
  const dailySolved = new Map<string, Set<string>>();
  const dailySubs = new Map<string, number>();
  const platforms = new Map<string, PlatformActivity>();
  let submissionsCounted = 0;
  let acceptedCounted = 0;

  for (const sub of inRange) {
    const key = index.keyOf(sub);
    const problem = index.problems.get(key);
    const platform = platforms.get(sub.platform) ?? { platform: sub.platform, solved: 0, submissions: 0 };
    platforms.set(sub.platform, platform);
    platform.submissions++;
    dailySubs.set(sub.day, (dailySubs.get(sub.day) ?? 0) + 1);
    tries.set(key, (tries.get(key) ?? 0) + 1);

    // Matches the Activity page: once a problem is accepted, later
    // submissions to it don't count toward acceptance
    const firstAc = problem?.firstAcEpoch ?? null;
    if (firstAc == null || sub.epoch <= firstAc) {
      submissionsCounted++;
      if (sub.ac === true) acceptedCounted++;
    }

    if (sub.ac === true) {
      const day = dailySolved.get(sub.day) ?? new Set<string>();
      dailySolved.set(sub.day, day);
      day.add(key);
      if (!solved.has(key)) {
        solved.set(key, {
          key,
          platform: sub.platform,
          name: problem?.name ?? sub.problem,
          url: problem?.url ?? sub.url,
          day: sub.day,
          epoch: sub.epoch,
          attempts: tries.get(key)!,
          firstTime: firstAc === sub.epoch,
        });
        platform.solved++;
      }
    } else if (!solved.has(key)) {
      attempted.set(key, {
        key,
        platform: sub.platform,
        name: problem?.name ?? sub.problem,
        url: problem?.url ?? sub.url,
        attempts: tries.get(key)!,
        lastVerdict: sub.verdict,
        lastDay: sub.day,
        solvedLaterDay: problem?.firstAcDay != null && problem.firstAcDay > to ? problem.firstAcDay : null,
      });
    }
  }

  const solvedList = [...solved.values()].sort((a, b) => a.epoch - b.epoch);
  const days = daysBetween(from, to).map((day) => ({
    day,
    submissions: dailySubs.get(day) ?? 0,
    solved: dailySolved.get(day)?.size ?? 0,
  }));

  return {
    from,
    to,
    submissions: inRange.length,
    solved: solvedList,
    newSolves: solvedList.filter((s) => s.firstTime).length,
    acceptance: submissionsCounted > 0 ? acceptedCounted / submissionsCounted : null,
    acceptedCounted,
    submissionsCounted,
    activeDays: days.filter((d) => d.submissions > 0).length,
    days,
    byPlatform: [...platforms.values()].sort((a, b) => b.solved - a.solved || b.submissions - a.submissions),
    upsolve: [...attempted.values()]
      .filter((p) => !solved.has(p.key))
      .sort((a, b) => b.attempts - a.attempts || a.name.localeCompare(b.name)),
  };
}

// ---------- rating / difficulty and tag breakdowns ----------

export type ProblemMeta = {
  // Codeforces rating, AtCoder difficulty estimate, or a 1-4 style level
  rating?: number | null;
  // LeetCode "Easy" / "Medium" / "Hard", or a coach-supplied label
  difficulty?: string | null;
  tags?: string[];
};

export type Bucket = { label: string; count: number; order: number };

const PLATFORM_ORDER = ["Codeforces", "AtCoder", "LeetCode", "CodeChef", "CSES", "Kattis", "UVA", "SPOJ"];

const ATCODER_BANDS = ["Gray", "Brown", "Green", "Cyan", "Blue", "Yellow", "Orange", "Red"];

const LEETCODE_LEVELS: Record<string, number> = { easy: 0, medium: 1, hard: 2 };

// e.g. "Codeforces 1400", "AtCoder Green (800–1199)", "LeetCode Medium"; null when unrated
export function ratingBucket(platform: string, meta: ProblemMeta | undefined): Omit<Bucket, "count"> | null {
  if (!meta) return null;
  const platformRank = PLATFORM_ORDER.indexOf(platform) === -1 ? PLATFORM_ORDER.length : PLATFORM_ORDER.indexOf(platform);
  const base = platformRank * 100_000;
  const label = platform === "UVA" ? "Online Judge" : platform === "SPOJ" ? "Sphere" : platform;
  if (meta.rating != null && Number.isFinite(meta.rating)) {
    if (platform === "AtCoder") {
      const band = Math.min(Math.max(Math.floor(meta.rating / 400), 0), ATCODER_BANDS.length - 1);
      const low = band * 400;
      const range = band === ATCODER_BANDS.length - 1 ? `${low}+` : `${low}–${low + 399}`;
      return { label: `AtCoder ${ATCODER_BANDS[band]} (${range})`, order: base + band };
    }
    return { label: `${label} ${meta.rating}`, order: base + meta.rating };
  }
  if (meta.difficulty) {
    const text = meta.difficulty.trim();
    const level = LEETCODE_LEVELS[text.toLowerCase()];
    const pretty = text.charAt(0).toUpperCase() + text.slice(1);
    return { label: `${label} ${pretty}`, order: base + (level ?? 50) };
  }
  return null;
}

export function ratingBreakdown(
  solved: Pick<SolvedEntry, "key" | "platform">[],
  metaFor: (key: string) => ProblemMeta | undefined
): Bucket[] {
  const buckets = new Map<string, Bucket>();
  for (const problem of solved) {
    const bucket = ratingBucket(problem.platform, metaFor(problem.key)) ?? { label: "Unrated", order: Number.MAX_SAFE_INTEGER };
    const entry = buckets.get(bucket.label) ?? { ...bucket, count: 0 };
    entry.count++;
    buckets.set(bucket.label, entry);
  }
  return [...buckets.values()].sort((a, b) => a.order - b.order);
}

// Judges name the same topic differently (Codeforces "dsu", LeetCode "Union
// Find"); fold common synonyms together and tidy lower-case tags for display.
const TAG_NAMES: Record<string, string> = {
  dsu: "Disjoint Set Union",
  "union find": "Disjoint Set Union",
  "union-find": "Disjoint Set Union",
  "disjoint set union": "Disjoint Set Union",
  "dfs and similar": "DFS and similar",
  "depth-first search": "DFS and similar",
  "breadth-first search": "BFS",
  dp: "Dynamic programming",
  "dynamic programming": "Dynamic programming",
  graph: "Graphs",
  graphs: "Graphs",
  tree: "Trees",
  trees: "Trees",
  string: "Strings",
  strings: "Strings",
  sortings: "Sorting",
  sorting: "Sorting",
  bitmasks: "Bit manipulation",
  "bit manipulation": "Bit manipulation",
  "hash table": "Hashing",
  hashing: "Hashing",
  "constructive algorithms": "Constructive",
  "shortest paths": "Shortest paths",
  "shortest path": "Shortest paths",
  "data structures": "Data structures",
  fft: "FFT",
  "2-sat": "2-SAT",
};

export function tagLabel(tag: string): string {
  const text = tag.trim().replace(/\s+/g, " ");
  const known = TAG_NAMES[text.toLowerCase()];
  if (known) return known;
  return text === text.toLowerCase() ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

export function tagBreakdown(
  solved: Pick<SolvedEntry, "key">[],
  metaFor: (key: string) => ProblemMeta | undefined,
  limit = 12
): Bucket[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const problem of solved) {
    const tags = new Set((metaFor(problem.key)?.tags ?? []).filter((t) => t.trim()).map(tagLabel));
    for (const tag of tags) {
      const id = tag.toLowerCase();
      const entry = counts.get(id) ?? { label: tag, count: 0 };
      entry.count++;
      counts.set(id, entry);
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit)
    .map((entry, order) => ({ ...entry, order }));
}
