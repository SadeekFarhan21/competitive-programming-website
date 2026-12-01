import { handles } from "./config";
import { atcoderTopicwise } from "./atcoder-topicwise";
import { youkn0wwho } from "./youkn0wwho";
import { halimBook } from "./halim-book";
import { keyFromUrl } from "./problem-key";
import type { ProblemMeta } from "./training";
import type { PlanProblem } from "./plans";

// Ratings and tags for the training pages' breakdowns. Each judge's own data
// wins: the Codeforces API for Codeforces, LeetCode's GraphQL for LeetCode,
// AtCoder Problems estimates (via the bundled Topicwise list) for AtCoder, and
// the bundled topic lists for everything else. A coach's rating/topic is the
// fallback. Network sources are cached and fail soft to "unrated".

const FETCH_TIMEOUT_MS = 8000;

type MetaMap = Map<string, ProblemMeta>;

function merge(map: MetaMap, key: string | null, meta: ProblemMeta) {
  if (!key) return;
  const existing = map.get(key);
  if (!existing) {
    map.set(key, { ...meta, tags: [...(meta.tags ?? [])] });
    return;
  }
  existing.rating ??= meta.rating;
  existing.difficulty ??= meta.difficulty;
  for (const tag of meta.tags ?? []) if (!existing.tags!.includes(tag)) existing.tags!.push(tag);
}

let bundled: MetaMap | null = null;

function bundledMeta(): MetaMap {
  if (bundled) return bundled;
  const map: MetaMap = new Map();
  for (const p of atcoderTopicwise.problems) {
    merge(map, `atcoder:${p.id.toLowerCase()}`, {
      rating: p.difficulty,
      tags: [atcoderTopicwise.topics[p.topic]?.title ?? p.topic],
    });
  }
  for (const p of youkn0wwho.problems) {
    const key = keyFromUrl(p.url);
    if (!key || key.startsWith("codeforces:") || key.startsWith("atcoder:") || key.startsWith("leetcode:")) continue;
    merge(map, key, { tags: [youkn0wwho.topics[p.topic]?.title ?? p.topic] });
  }
  for (const p of halimBook) {
    const key = keyFromUrl(p.url);
    if (!key || key.startsWith("leetcode:") || !p.topic) continue;
    merge(map, key, { tags: [p.topic] });
  }
  bundled = map;
  return map;
}

async function codeforcesMeta(): Promise<MetaMap> {
  const map: MetaMap = new Map();
  if (!handles.codeforces) return map;
  try {
    const res = await fetch(
      `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handles.codeforces)}&from=1&count=10000`,
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) }
    );
    const data = await res.json();
    if (data.status !== "OK") throw new Error(data.comment ?? "Codeforces error");
    for (const s of data.result as { problem: { contestId?: number; index: string; rating?: number; tags?: string[] } }[]) {
      const p = s.problem;
      if (p.contestId == null) continue;
      merge(map, `codeforces:${p.contestId}${p.index.toUpperCase()}`, { rating: p.rating ?? null, tags: p.tags ?? [] });
    }
  } catch (error) {
    console.error(`Codeforces ratings unavailable: ${error}`);
  }
  return map;
}

async function leetcodeMeta(slugs: string[]): Promise<MetaMap> {
  const map: MetaMap = new Map();
  const unique = [...new Set(slugs)].filter((s) => /^[a-z0-9-]+$/.test(s)).sort().slice(0, 80);
  if (unique.length === 0) return map;
  // One request: an aliased question() lookup per slug
  const fields = unique
    .map((slug, i) => `q${i}: question(titleSlug: "${slug}") { titleSlug difficulty topicTags { name } }`)
    .join("\n");
  try {
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: "https://leetcode.com/",
        Origin: "https://leetcode.com",
        "User-Agent": "Mozilla/5.0",
      },
      body: JSON.stringify({ query: `query {\n${fields}\n}` }),
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    for (const q of Object.values(payload.data ?? {}) as ({ titleSlug: string; difficulty: string; topicTags: { name: string }[] } | null)[]) {
      if (!q) continue;
      merge(map, `leetcode:${q.titleSlug}`, { difficulty: q.difficulty, tags: q.topicTags.map((t) => t.name) });
    }
  } catch (error) {
    console.error(`LeetCode difficulties unavailable: ${error}`);
  }
  return map;
}

export type MetaLookup = (key: string) => ProblemMeta | undefined;

// Metadata for the given problem keys, plus coach-supplied values from plan problems.
// `aliases` maps a grouped key to every key the problem is known by.
export async function loadProblemMeta(
  problems: { key: string; aliases: string[] }[],
  planProblems: PlanProblem[]
): Promise<MetaLookup> {
  const allKeys = new Set(problems.flatMap((p) => [p.key, ...p.aliases]));
  for (const p of planProblems) for (const key of p.keys) allKeys.add(key);
  const leetcodeSlugs = [...allKeys]
    .filter((k) => k.startsWith("leetcode:") && !k.startsWith("leetcode:title:"))
    .map((k) => k.slice("leetcode:".length));
  const needsCodeforces = [...allKeys].some((k) => k.startsWith("codeforces:"));

  const [cf, lc] = await Promise.all([
    needsCodeforces ? codeforcesMeta() : Promise.resolve<MetaMap>(new Map()),
    leetcodeMeta(leetcodeSlugs),
  ]);
  const local = bundledMeta();

  const fromSources = (keys: string[]): ProblemMeta | undefined => {
    for (const source of [cf, lc, local]) {
      for (const key of keys) {
        const meta = source.get(key);
        if (meta && (meta.rating != null || meta.difficulty || meta.tags?.length)) return meta;
      }
    }
    return undefined;
  };

  const coach = new Map<string, ProblemMeta>();
  for (const p of planProblems) {
    const meta = { rating: p.rating, difficulty: p.difficulty, tags: p.topic ? p.topic.split(/\s*,\s*/) : [] };
    for (const key of p.keys) if (!coach.has(key)) coach.set(key, meta);
  }

  const resolved = new Map<string, ProblemMeta | undefined>();
  const lookup = (keys: string[]): ProblemMeta | undefined => {
    const real = fromSources(keys);
    const planned = keys.map((k) => coach.get(k)).find(Boolean);
    if (!real) return planned;
    if (!planned) return real;
    return {
      rating: real.rating ?? (real.difficulty ? null : planned.rating),
      difficulty: real.difficulty ?? planned.difficulty,
      tags: real.tags?.length ? real.tags : planned.tags,
    };
  };
  for (const p of problems) resolved.set(p.key, lookup([p.key, ...p.aliases]));
  for (const p of planProblems) resolved.set(p.keys[0], lookup(p.keys));
  return (key) => resolved.get(key);
}
