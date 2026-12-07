import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { Marked } from "marked";
import { isDateKey } from "./week";
import { problemKeys } from "./problem-key";

// Coach plans live in content/plans/{weekly,daily}/<YYYY-MM-DD>.md: YAML
// frontmatter plus a free-form Markdown body. Weekly files are keyed by the
// Monday of the week. See README.md, "Coach plans".

export type PlanKind = "weekly" | "daily";

export type PlanProblem = {
  name: string;
  url: string | null;
  platform: string;
  id: string | null;
  rating: number | null;
  difficulty: string | null;
  topic: string | null;
  why: string | null;
  keys: string[];
};

export type Plan = {
  kind: PlanKind;
  date: string;
  file: string;
  title: string;
  focus: string | null;
  hours: number | null;
  problems: PlanProblem[];
  notesHtml: string;
  // Fields that were present but unusable; shown on the page instead of failing the build
  warnings: string[];
};

export type PlanResult = { plan: Plan | null; error: string | null; file: string };

const PLANS_DIR = path.join(process.cwd(), "content", "plans");

export function planFile(kind: PlanKind, date: string): string {
  return `content/plans/${kind}/${date}.md`;
}

export function listPlanDates(kind: PlanKind): string[] {
  try {
    return fs
      .readdirSync(path.join(PLANS_DIR, kind))
      .filter((name) => name.endsWith(".md"))
      .map((name) => name.slice(0, -3))
      .filter(isDateKey)
      .sort();
  } catch {
    return [];
  }
}

// Plan bodies are written by a bot, so raw HTML is shown as text, not rendered
const markdown = new Marked({ gfm: true, breaks: false });
markdown.use({
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
    link({ href, title, tokens }) {
      const label = this.parser.parseInline(tokens);
      const safe = /^(https?:|mailto:|\/|#)/i.test(href) ? href : "#";
      const external = /^https?:/i.test(safe);
      return `<a href="${escapeHtml(safe)}"${title ? ` title="${escapeHtml(title)}"` : ""}${
        external ? ' target="_blank" rel="noopener noreferrer"' : ""
      }>${label}</a>`;
    },
    image({ text }) {
      return escapeHtml(text);
    },
  },
});

// Also renders the agent pages (/new, /to-do), which bots write too
export function renderMarkdown(text: string): string {
  const body = text.trim();
  return body ? (markdown.parse(body, { async: false }) as string) : "";
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function splitFrontmatter(source: string): { data: unknown; body: string } {
  const text = source.replace(/^﻿/, "");
  const m = text.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/);
  if (!m) return { data: {}, body: text };
  return { data: parseYaml(m[1]) ?? {}, body: m[2] };
}

const str = (value: unknown): string | null => {
  if (value == null) return null;
  const text = String(value).trim();
  return text ? text : null;
};

const num = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
};

function platformFromUrl(url: string | null): string | null {
  if (!url) return null;
  const host = (() => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();
  if (host.includes("codeforces")) return "Codeforces";
  if (host === "atcoder.jp") return "AtCoder";
  if (host.startsWith("leetcode")) return "LeetCode";
  if (host === "codechef.com") return "CodeChef";
  if (host === "cses.fi") return "CSES";
  if (host.endsWith("kattis.com")) return "Kattis";
  if (host.includes("onlinejudge.org")) return "UVA";
  if (host === "spoj.com") return "SPOJ";
  return null;
}

function parseProblem(raw: unknown, index: number, warnings: string[]): PlanProblem | null {
  if (typeof raw === "string") raw = { url: /^https?:/.test(raw) ? raw : null, name: raw };
  if (!raw || typeof raw !== "object") {
    warnings.push(`problems[${index}] is not a list item with fields`);
    return null;
  }
  const p = raw as Record<string, unknown>;
  const url = str(p.url) ?? str(p.link);
  const name = str(p.name) ?? str(p.title) ?? str(p.id) ?? url;
  if (!name) {
    warnings.push(`problems[${index}] has no name or url`);
    return null;
  }
  const platform = str(p.platform) ?? platformFromUrl(url) ?? "Other";
  const ratingValue = p.rating ?? p.difficulty;
  const rating = num(ratingValue);
  const difficulty = rating == null ? str(p.difficulty) ?? str(p.rating) : null;
  const id = str(p.id) ?? str(p.problem_id) ?? str(p.problemId);
  const topicValue = Array.isArray(p.topic) ? p.topic.join(", ") : p.topic ?? (Array.isArray(p.tags) ? p.tags.join(", ") : p.tags);
  return {
    name,
    url,
    platform,
    id,
    rating,
    difficulty,
    topic: str(topicValue),
    why: str(p.why),
    keys: problemKeys({ platform, name, url, id }),
  };
}

export function parsePlan(kind: PlanKind, date: string, source: string): Plan {
  const { data, body } = splitFrontmatter(source);
  const fm = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const warnings: string[] = [];
  const rawProblems = fm.problems ?? [];
  if (!Array.isArray(rawProblems)) warnings.push("problems should be a list");
  const problems = (Array.isArray(rawProblems) ? rawProblems : [])
    .map((raw, i) => parseProblem(raw, i, warnings))
    .filter((p): p is PlanProblem => p != null);
  const hours = num(fm.hours);
  if (fm.hours != null && hours == null) warnings.push(`hours should be a number, got "${String(fm.hours)}"`);
  return {
    kind,
    date,
    file: planFile(kind, date),
    title: str(fm.title) ?? (kind === "weekly" ? "Weekly plan" : "Daily plan"),
    focus: str(fm.focus),
    hours,
    problems,
    notesHtml: renderMarkdown(body),
    warnings,
  };
}

export function loadPlan(kind: PlanKind, date: string): PlanResult {
  const file = planFile(kind, date);
  let source: string;
  try {
    source = fs.readFileSync(path.join(PLANS_DIR, kind, `${date}.md`), "utf8");
  } catch {
    return { plan: null, error: null, file };
  }
  try {
    return { plan: parsePlan(kind, date, source), error: null, file };
  } catch (error) {
    return { plan: null, error: error instanceof Error ? error.message : String(error), file };
  }
}
