// Display names and colors for judges, matching the Activity page. Kept here
// rather than imported from RecentFeed.tsx, whose "use client" exports reach
// server components as client references instead of values.

export const PLATFORM_LABELS: Record<string, string> = {
  SPOJ: "Sphere",
  UVA: "Online Judge",
};

export const PLATFORM_TEXT: Record<string, string> = {
  Codeforces: "text-red-400",
  AtCoder: "text-sky-400",
  LeetCode: "text-amber-400",
  CodeChef: "text-orange-300",
  SPOJ: "text-pink-400",
  CSES: "text-lime-400",
  Kattis: "text-violet-400",
  UVA: "text-blue-400",
};

export const PLATFORM_DOT: Record<string, string> = {
  Codeforces: "bg-red-400",
  AtCoder: "bg-sky-400",
  LeetCode: "bg-amber-400",
  CodeChef: "bg-orange-300",
  SPOJ: "bg-pink-400",
  CSES: "bg-lime-400",
  Kattis: "bg-violet-400",
  UVA: "bg-blue-400",
};

export const platformLabel = (platform: string) => PLATFORM_LABELS[platform] ?? platform;
