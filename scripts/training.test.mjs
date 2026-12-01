import test from "node:test";
import assert from "node:assert/strict";
import { addDays, dayKeyOf, isDateKey, weekRange, weekStart } from "../lib/week.ts";
import { keyFromUrl, problemKeys } from "../lib/problem-key.ts";
import { ProblemIndex, periodStats, planStatus, ratingBreakdown, tagBreakdown } from "../lib/training.ts";

test("weeks start on Monday in Eastern Time", () => {
  assert.equal(weekStart("2026-12-03"), "2026-11-30"); // Thursday
  assert.equal(weekStart("2026-11-30"), "2026-11-30"); // Monday
  assert.equal(weekStart("2026-12-06"), "2026-11-30"); // Sunday
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  // 03:30 UTC on Monday is still Sunday evening in New York
  assert.equal(dayKeyOf(Date.UTC(2026, 10, 30, 3, 30) / 1000), "2026-11-29");
  assert.equal(weekRange("2026-11-30"), "Nov 30 – Dec 6, 2026");
  assert.equal(weekRange("2026-12-28"), "Dec 28, 2026 – Jan 3, 2027");
  assert.equal(weekRange("2025-12-29"), "Dec 29, 2025 – Jan 4, 2026");
  assert.ok(isDateKey("2026-02-28"));
  assert.ok(!isDateKey("2026-02-30"));
  assert.ok(!isDateKey("latest"));
});

test("problem keys match across URL shapes and names", () => {
  assert.equal(keyFromUrl("https://codeforces.com/contest/1515/problem/B"), "codeforces:1515B");
  assert.equal(keyFromUrl("https://codeforces.com/problemset/problem/1515/b/"), "codeforces:1515B");
  assert.equal(keyFromUrl("https://atcoder.jp/contests/abc481/tasks/abc481_b"), "atcoder:abc481_b");
  assert.equal(keyFromUrl("https://leetcode.com/problems/gas-station/description/"), "leetcode:gas-station");
  assert.equal(keyFromUrl("https://www.codechef.com/START100/problems/ezspeak"), "codechef:EZSPEAK");
  assert.equal(keyFromUrl("https://cses.fi/problemset/task/1621"), "cses:1621");
  assert.equal(keyFromUrl("https://open.kattis.com/problems/carrots"), "kattis:carrots");
  assert.equal(keyFromUrl("https://onlinejudge.org/external/130/13025.pdf"), "uva:13025");
  assert.equal(keyFromUrl("not a url"), null);

  const planned = problemKeys({ platform: "Codeforces", name: "Phoenix and Puzzle", url: "https://codeforces.com/contest/1515/problem/B" });
  const submitted = problemKeys({ platform: "Codeforces", name: "1515B - Phoenix and Puzzle", url: null });
  assert.ok(planned.some((k) => submitted.includes(k)));

  // platform + id, no URL
  assert.ok(problemKeys({ platform: "CSES", id: 1621, name: "Distinct Numbers" }).includes("cses:1621"));
  // LeetCode title without URL still matches the slug
  assert.ok(problemKeys({ platform: "LeetCode", name: "Gas Station" }).includes("leetcode:gas-station"));
});

const ET = (iso) => Math.floor(Date.parse(iso) / 1000);

function sub(platform, problem, iso, ac, extra = {}) {
  const epoch = ET(iso);
  const url = extra.url ?? null;
  return {
    platform,
    epoch,
    problem,
    verdict: ac ? "OK" : "WRONG_ANSWER",
    ac,
    url,
    keys: problemKeys({ platform, name: problem, url }),
    day: dayKeyOf(epoch),
  };
}

const subs = [
  // Solved before the week
  sub("Codeforces", "1167C - News Distribution", "2026-10-26T13:42:00Z", true),
  // During the week of Nov 30: two WA then AC on Tuesday
  sub("Codeforces", "277A - Learning Languages", "2026-12-01T15:00:00Z", false),
  sub("Codeforces", "277A - Learning Languages", "2026-12-01T15:10:00Z", false),
  sub("Codeforces", "277A - Learning Languages", "2026-12-01T15:20:00Z", true),
  // Re-submit to an already-solved problem: not counted in acceptance
  sub("Codeforces", "1167C - News Distribution", "2026-12-02T15:00:00Z", true),
  // Attempted, never solved
  sub("LeetCode", "Redundant Connection", "2026-12-03T15:00:00Z", false),
  // Attempted this week, solved next week
  sub("AtCoder", "abc177_d", "2026-12-04T15:00:00Z", false, { url: "https://atcoder.jp/contests/abc177/tasks/abc177_d" }),
  sub("AtCoder", "abc177_d", "2026-12-08T15:00:00Z", true, { url: "https://atcoder.jp/contests/abc177/tasks/abc177_d" }),
  // Previous week
  sub("Codeforces", "1515B - Phoenix and Puzzle", "2026-11-29T18:41:00Z", true),
];

test("week stats count unique solves, acceptance, active days and upsolves", () => {
  const index = new ProblemIndex(subs);
  const week = periodStats(subs, index, "2026-11-30", "2026-12-06");
  assert.equal(week.submissions, 6);
  assert.deepEqual(
    week.solved.map((s) => [s.name, s.firstTime, s.attempts]),
    [
      ["277A - Learning Languages", true, 3],
      ["1167C - News Distribution", false, 1],
    ]
  );
  assert.equal(week.newSolves, 1);
  // 5 counted (re-submit excluded), 1 accepted
  assert.equal(week.submissionsCounted, 5);
  assert.equal(week.acceptedCounted, 1);
  assert.equal(week.activeDays, 4);
  assert.deepEqual(week.days.map((d) => d.solved), [0, 1, 1, 0, 0, 0, 0]);
  assert.deepEqual(
    week.upsolve.map((u) => [u.name, u.solvedLaterDay]),
    [
      ["abc177_d", "2026-12-08"],
      ["Redundant Connection", null],
    ]
  );
  assert.deepEqual(week.byPlatform[0], { platform: "Codeforces", solved: 2, submissions: 4 });

  const previous = periodStats(subs, index, "2026-11-23", "2026-11-29");
  assert.equal(previous.solved.length, 1);
});

test("planned problem status", () => {
  const index = new ProblemIndex(subs);
  const keys = (platform, name, url) => problemKeys({ platform, name, url });
  assert.deepEqual(planStatus(index, keys("Codeforces", "Learning Languages", "https://codeforces.com/problemset/problem/277/A"), "2026-11-30"), {
    state: "solved",
    day: "2026-12-01",
    before: false,
    attempts: 3,
  });
  assert.equal(planStatus(index, keys("Codeforces", "News", "https://codeforces.com/contest/1167/problem/C"), "2026-11-30").before, true);
  assert.equal(planStatus(index, keys("LeetCode", "Redundant Connection", null), "2026-11-30").state, "attempted");
  assert.equal(planStatus(index, keys("CSES", "Building Roads", "https://cses.fi/problemset/task/1666"), "2026-11-30").state, "not-started");
});

test("rating and tag breakdowns", () => {
  const meta = new Map([
    ["codeforces:277A", { rating: 1400, tags: ["dsu", "dfs and similar"] }],
    ["leetcode:gas-station", { difficulty: "Medium", tags: ["Greedy", "dsu"] }],
    ["atcoder:abc177_d", { rating: 676, tags: ["DSU"] }],
  ]);
  const solved = [
    { key: "atcoder:abc177_d", platform: "AtCoder" },
    { key: "leetcode:gas-station", platform: "LeetCode" },
    { key: "codeforces:277A", platform: "Codeforces" },
    { key: "kattis:carrots", platform: "Kattis" },
  ];
  assert.deepEqual(
    ratingBreakdown(solved, (k) => meta.get(k)).map((b) => b.label),
    ["Codeforces 1400", "AtCoder Brown (400–799)", "LeetCode Medium", "Unrated"]
  );
  const tags = tagBreakdown(solved, (k) => meta.get(k));
  assert.deepEqual(tags[0], { label: "Disjoint Set Union", count: 3, order: 0 });
  assert.deepEqual(tags.map((t) => t.label).sort(), ["DFS and similar", "Disjoint Set Union", "Greedy"]);
});
