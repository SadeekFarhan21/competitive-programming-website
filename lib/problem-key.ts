// Canonical problem identity, so a coach's plan entry and a judge submission
// match even when their URLs differ (e.g. Codeforces /contest/1515/problem/B vs
// /problemset/problem/1515/B). Keys look like "codeforces:1515B" or
// "leetcode:gas-station". No runtime imports, so tests can load this file directly.

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean)
    .join("-");
}

const PLATFORM_ALIASES: Record<string, string> = {
  codeforces: "codeforces",
  cf: "codeforces",
  atcoder: "atcoder",
  leetcode: "leetcode",
  codechef: "codechef",
  cses: "cses",
  kattis: "kattis",
  "open kattis": "kattis",
  uva: "uva",
  "online judge": "uva",
  onlinejudge: "uva",
  spoj: "spoj",
  sphere: "spoj",
};

// Lower-case platform key ("codeforces"), or the input lower-cased if unknown
export function platformKey(platform: string): string {
  const value = platform.trim().toLowerCase();
  return PLATFORM_ALIASES[value] ?? value;
}

export function keyFromUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const path = url.pathname.replace(/\/+$/, "");
  let m: RegExpMatchArray | null;

  if (host === "codeforces.com" || host === "codeforces.ml" || host === "m1.codeforces.com") {
    m =
      path.match(/^\/problemset\/problem\/(\d+)\/([A-Za-z]\d*)$/) ??
      path.match(/^\/(?:contest|gym)\/(\d+)\/problem\/([A-Za-z]\d*)$/);
    return m ? `codeforces:${m[1]}${m[2].toUpperCase()}` : null;
  }
  if (host === "atcoder.jp") {
    m = path.match(/^\/contests\/[^/]+\/tasks\/([^/]+)$/);
    return m ? `atcoder:${m[1].toLowerCase()}` : null;
  }
  if (host === "leetcode.com" || host === "leetcode.cn") {
    m = path.match(/^\/problems\/([^/]+)/);
    return m ? `leetcode:${m[1].toLowerCase()}` : null;
  }
  if (host === "codechef.com") {
    m = path.match(/^\/(?:[^/]+\/)?problems\/([^/]+)$/);
    return m ? `codechef:${m[1].toUpperCase()}` : null;
  }
  if (host.endsWith("kattis.com")) {
    m = path.match(/\/problems\/([^/]+)$/);
    return m ? `kattis:${m[1].toLowerCase()}` : null;
  }
  if (host === "cses.fi") {
    m = path.match(/^\/problemset\/(?:task|view)\/(\d+)$/);
    return m ? `cses:${m[1]}` : null;
  }
  if (host === "onlinejudge.org" || host === "uva.onlinejudge.org") {
    m = path.match(/\/external\/\d+\/(\d+)\.pdf$/);
    return m ? `uva:${Number(m[1])}` : null;
  }
  if (host === "spoj.com") {
    m = path.match(/^\/problems\/([^/]+)$/);
    return m ? `spoj:${m[1].toUpperCase()}` : null;
  }
  return null;
}

// Keys derivable from a platform plus a problem id or display name, e.g.
// ("Codeforces", "1515B - Phoenix and Puzzle") → codeforces:1515B.
export function keysFromName(platform: string, name: string | null | undefined): string[] {
  const p = platformKey(platform);
  const text = (name ?? "").trim();
  if (!p || !text) return [];
  const keys: string[] = [];
  let m: RegExpMatchArray | null;
  switch (p) {
    case "codeforces":
      if ((m = text.match(/^(\d+)\s*([A-Za-z]\d*)\b/))) keys.push(`codeforces:${m[1]}${m[2].toUpperCase()}`);
      break;
    case "atcoder":
      if (/^[a-z0-9_]+_[a-z0-9]+$/i.test(text)) keys.push(`atcoder:${text.toLowerCase()}`);
      break;
    case "leetcode":
      keys.push(`leetcode:${slugify(text.replace(/^\d+\.\s*/, ""))}`);
      break;
    case "codechef":
      if (/^[A-Z0-9_]+$/i.test(text)) keys.push(`codechef:${text.toUpperCase()}`);
      break;
    case "cses":
      if (/^\d+$/.test(text)) keys.push(`cses:${text}`);
      break;
    case "uva":
      if ((m = text.match(/^(\d+)\b/))) keys.push(`uva:${Number(m[1])}`);
      break;
    case "kattis":
      if (/^[a-z0-9]+$/.test(text)) keys.push(`kattis:${text}`);
      break;
    case "spoj":
      if (/^[A-Z0-9_]+$/.test(text)) keys.push(`spoj:${text}`);
      break;
  }
  // Title match as a last resort (CSES, SPOJ and Kattis store titles)
  keys.push(`${p}:title:${slugify(text)}`);
  return keys;
}

export type ProblemRef = {
  platform: string;
  name?: string | null;
  url?: string | null;
  id?: string | number | null;
};

// Every key that identifies this problem, most specific first
export function problemKeys(ref: ProblemRef): string[] {
  const keys = [
    keyFromUrl(ref.url),
    ...(ref.id != null && String(ref.id).trim() ? keysFromName(ref.platform, String(ref.id)) : []),
    ...keysFromName(ref.platform, ref.name),
  ].filter((key): key is string => key != null);
  return [...new Set(keys)];
}
