import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const submissions = require("../data/submissions.json");
const seedPath = path.join(process.cwd(), "content", "weekly", "2026-11-30.json");

function normalizeTitle(value) {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
}

function codeforcesKey(value) {
  const match = value.trim().match(/^(\d+)\s*([A-Za-z]\d*)\b/);
  return match ? `${match[1]}${match[2].toUpperCase()}` : null;
}

function statusFor(platform, problem, id) {
  const keys = new Set([
    `${platform}:${normalizeTitle(problem)}`,
    id ? `${platform}:${normalizeTitle(id)}` : null,
    platform === "Codeforces" ? `${platform}:${normalizeTitle(codeforcesKey(problem) ?? "")}` : null,
    platform === "Codeforces" && id
      ? `${platform}:${normalizeTitle(codeforcesKey(id) ?? "")}`
      : null,
  ]);
  let attempts = 0;
  let solved = false;
  for (const sub of submissions) {
    if (sub.platform !== platform) continue;
    const subKeys = new Set([
      `${sub.platform}:${normalizeTitle(sub.problem)}`,
      sub.platform === "Codeforces"
        ? `${sub.platform}:${normalizeTitle(codeforcesKey(sub.problem) ?? "")}`
        : null,
    ]);
    const hit = [...keys].some((key) => key && subKeys.has(key));
    if (!hit) continue;
    attempts += 1;
    solved ||= sub.ac === true;
  }
  if (solved) return "solved";
  if (attempts > 0) return "attempted";
  return "not_started";
}

test("seeded example week file is present and marked as example", () => {
  const content = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  assert.equal(content.week, "2026-11-30");
  assert.equal(content.example, true);
  assert.ok(Array.isArray(content.problems));
  assert.equal(content.problems.length, 4);
  assert.ok(content.notes.includes("example=true") || content.summary.toLowerCase().includes("example"));
});

test("seed problems match submissions.json statuses", () => {
  const content = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  const statuses = content.problems.map((problem) =>
    statusFor(problem.platform, problem.problem, problem.id)
  );
  assert.equal(statuses[0], "solved"); // 1515B Phoenix and Puzzle
  assert.equal(statuses[1], "not_started"); // 1669A
  assert.equal(statuses[2], "solved"); // Counting Bits
  assert.ok(["solved", "attempted", "not_started"].includes(statuses[3]));
});
