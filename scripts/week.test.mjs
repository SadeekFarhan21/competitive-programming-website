import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import {
  currentWeekMonday,
  dateKeyInZone,
  mondayOfWeek,
  parseWeekParam,
  shiftWeek,
  sundayOfWeek,
  weekDates,
  weekEpochRange,
  WEEK_TIME_ZONE,
} from "../lib/week.ts";

const require = createRequire(import.meta.url);
const submissions = require("../data/submissions.json");

test("weeks are Monday–Sunday in America/New_York", () => {
  assert.equal(mondayOfWeek("2026-12-03", WEEK_TIME_ZONE), "2026-11-30");
  assert.equal(sundayOfWeek("2026-11-30", WEEK_TIME_ZONE), "2026-12-06");
  assert.deepEqual(weekDates("2026-11-30", WEEK_TIME_ZONE), [
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
    "2026-12-04",
    "2026-12-05",
    "2026-12-06",
  ]);
});

test("parseWeekParam normalizes any day to that week's Monday", () => {
  assert.equal(parseWeekParam("2026-12-03"), "2026-11-30");
  assert.equal(parseWeekParam(null), currentWeekMonday());
});

test("weekEpochRange covers Phoenix puzzle Sunday but not the following Monday", () => {
  // 2026-11-29 18:41:43 UTC is Sunday afternoon in America/New_York
  const phoenix = 1795977703;
  assert.equal(dateKeyInZone(phoenix, WEEK_TIME_ZONE), "2026-11-29");

  const weekOfNov23 = weekEpochRange("2026-11-23", WEEK_TIME_ZONE);
  assert.ok(phoenix >= weekOfNov23.startEpoch && phoenix < weekOfNov23.endEpoch);

  const weekOfNov30 = weekEpochRange("2026-11-30", WEEK_TIME_ZONE);
  assert.ok(phoenix < weekOfNov30.startEpoch);
});

test("sanity: week of 2026-11-23 matches bundled submissions.json", () => {
  const { startEpoch, endEpoch } = weekEpochRange("2026-11-23", WEEK_TIME_ZONE);
  const week = submissions.filter((sub) => sub.epoch >= startEpoch && sub.epoch < endEpoch);
  assert.equal(week.length, 5);

  const solved = new Set();
  const attempted = new Set();
  for (const sub of week) {
    const key = `${sub.platform}:${sub.problem}`;
    attempted.add(key);
    if (sub.ac === true) solved.add(key);
  }
  assert.equal(solved.size, 1);
  assert.equal(attempted.size, 1);
  assert.ok(solved.has("Codeforces:1515B - Phoenix and Puzzle"));
});

test("shiftWeek moves by seven local days", () => {
  assert.equal(shiftWeek("2026-11-30", -1, WEEK_TIME_ZONE), "2026-11-23");
  assert.equal(shiftWeek("2026-11-30", 1, WEEK_TIME_ZONE), "2026-12-07");
});
