import { handles } from "./config";

export type CodeforcesProblemMeta = {
  rating: number | null;
  tags: string[];
};

export type CodeforcesRating = {
  handle: string;
  rating: number | null;
  maxRating: number | null;
  rank: string | null;
};

type ProblemsetResponse = {
  status: string;
  result?: {
    problems: Array<{
      contestId: number;
      index: string;
      rating?: number;
      tags?: string[];
    }>;
  };
  comment?: string;
};

type UserInfoResponse = {
  status: string;
  result?: Array<{
    handle: string;
    rating?: number;
    maxRating?: number;
    rank?: string;
  }>;
  comment?: string;
};

function problemKey(contestId: number, index: string): string {
  return `${contestId}${index.toUpperCase()}`;
}

/** Parse "1515B - Title" / "1515B-Title" into contest+index. */
export function parseCodeforcesProblem(problem: string): { contestId: number; index: string } | null {
  const match = problem.trim().match(/^(\d+)\s*([A-Za-z]\d*)\b/);
  if (!match) return null;
  return { contestId: Number(match[1]), index: match[2].toUpperCase() };
}

let problemMetaPromise: Promise<Map<string, CodeforcesProblemMeta>> | null = null;

export async function getCodeforcesProblemMeta(): Promise<Map<string, CodeforcesProblemMeta>> {
  if (!problemMetaPromise) {
    problemMetaPromise = fetchCodeforcesProblemMeta().catch((error) => {
      problemMetaPromise = null;
      throw error;
    });
  }
  return problemMetaPromise;
}

async function fetchCodeforcesProblemMeta(): Promise<Map<string, CodeforcesProblemMeta>> {
  const response = await fetch("https://codeforces.com/api/problemset.problems", {
    next: { revalidate: 86_400 },
  });
  if (!response.ok) throw new Error(`Codeforces problemset HTTP ${response.status}`);
  const body = (await response.json()) as ProblemsetResponse;
  if (body.status !== "OK" || !body.result) {
    throw new Error(body.comment ?? "Codeforces problemset request failed");
  }
  const map = new Map<string, CodeforcesProblemMeta>();
  for (const problem of body.result.problems) {
    map.set(problemKey(problem.contestId, problem.index), {
      rating: problem.rating ?? null,
      tags: problem.tags ?? [],
    });
  }
  return map;
}

export async function getCodeforcesRating(handle = handles.codeforces): Promise<CodeforcesRating | null> {
  if (!handle) return null;
  try {
    const response = await fetch(
      `https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`,
      { next: { revalidate: 3_600 } }
    );
    if (!response.ok) return null;
    const body = (await response.json()) as UserInfoResponse;
    const user = body.status === "OK" ? body.result?.[0] : null;
    if (!user) return null;
    return {
      handle: user.handle,
      rating: user.rating ?? null,
      maxRating: user.maxRating ?? null,
      rank: user.rank ?? null,
    };
  } catch {
    return null;
  }
}

export function lookupCodeforcesMeta(
  problem: string,
  meta: Map<string, CodeforcesProblemMeta>
): CodeforcesProblemMeta | null {
  const parsed = parseCodeforcesProblem(problem);
  if (!parsed) return null;
  return meta.get(problemKey(parsed.contestId, parsed.index)) ?? null;
}
