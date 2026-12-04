// Shared judge labels, colors, and verdict helpers. Kept free of "use client" so
// Server Components can import them as plain values.

export const PLATFORM_OPTIONS = [
  "Codeforces",
  "AtCoder",
  "LeetCode",
  "CodeChef",
  "SPOJ",
  "CSES",
  "Kattis",
  "UVA",
];

export const PLATFORM_LABELS: Record<string, string> = {
  SPOJ: "Sphere",
  UVA: "Online Judge",
};

export const PLATFORM_COLORS: Record<string, string> = {
  Codeforces: "text-red-400",
  AtCoder: "text-sky-400",
  LeetCode: "text-amber-400",
  CodeChef: "text-orange-300",
  SPOJ: "text-pink-400",
  UVA: "text-blue-400",
};

export function standardVerdict(verdict: string, platform: string): string {
  const value = verdict.toLowerCase().replace(/[_-]+/g, " ");

  // Some judges report scored results (for example, "16/19 TLE") instead
  // of using the word "partial". Normalize those results consistently.
  const score = value.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (score) {
    const earned = Number(score[1]);
    const possible = Number(score[2]);
    if (possible > 0 && earned === possible) return "Accepted";
    if (possible > 0 && earned > 0 && earned < possible) return "Partially Accepted";
  }

  if (value === "wa" || value === "wrong answer") return "Wrong Answer";
  if (value === "re" && platform === "AtCoder") return "Runtime Error";
  if (value === "ac" && platform === "AtCoder") return "Accepted";
  if (platform === "CSES" && value.includes("reject")) return "Wrong Answer";
  if (value === "ok" || value === "ac" || value.includes("accepted")) return "Accepted";
  if (value.includes("wrong answer")) return "Wrong Answer";
  if (value.includes("runtime")) return "Runtime Error";
  if (value === "ce" || value.includes("compile") || value.includes("compilation")) {
    return "Compilation Error";
  }
  if (value === "tle" || value.includes("time limit")) return "Time Limit Exceeded";
  if (value.includes("memory limit")) return "Memory Limit Exceeded";
  if (value.includes("presentation")) return "Presentation Error";
  if (value.includes("partial")) return "Partially Accepted";
  if (value.includes("queue")) return "In Queue";
  if (value.includes("reject")) return "Rejected";
  return verdict
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function verdictColor(verdict: string) {
  const value = verdict.toLowerCase();
  if (["ok", "ac", "accepted"].includes(value)) return "text-emerald-400";
  if (value.includes("presentation")) return "text-yellow-300";
  if (value.includes("partial")) return "text-amber-400";
  return "text-red-400";
}
