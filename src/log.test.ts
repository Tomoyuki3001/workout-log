import assert from "node:assert/strict";
import { test } from "node:test";
import * as log from "./log.ts";

let at = 0;
const set = (date: string, weight: number, reps: number, exerciseId = "bench") => ({
  id: String(++at), date, exerciseId, weight, reps, at,
});

test("a week starts on Monday, also across a year", () => {
  assert.deepEqual(log.weekOf("2026-12-27").at(0), "2026-12-21");
  assert.deepEqual(log.weekOf("2026-12-21").at(0), "2026-12-21");
  assert.deepEqual(log.weekOf("2027-01-01").at(0), "2026-12-28");
  assert.deepEqual(log.weekOf("2027-01-01").at(6), "2027-01-03");
});

test("only real days are accepted", () => {
  assert.ok(log.isDay("2028-02-29"));
  for (const day of ["2026-02-29", "2026-13-01", "26-1-1", "", null]) assert.ok(!log.isDay(day));
});

test("sets show one weight only when it stays the same", () => {
  assert.equal(log.showSets([set("d", 60, 8), set("d", 60, 7)], "kg"), "60 kg × 8, 7");
  assert.equal(log.showSets([set("d", 60, 8), set("d", 62.5, 6)], "kg"), "60\u00a0kg\u00a0×\u00a08, 62.5\u00a0kg\u00a0×\u00a06");
  assert.equal(log.showSets([set("d", 0, 8), set("d", 0, 7)], "kg"), "8, 7 reps");
});

test("weights entered in lbs come back unchanged", () => {
  for (let lbs = 0; lbs <= 700; lbs += 2.5)
    assert.equal(log.showWeight(log.toKg(lbs, "lbs"), "lbs"), lbs);
});

test("last time is the latest earlier day of the same exercise", () => {
  const sets = [set("2026-12-16", 55, 8), set("2026-12-23", 57.5, 8), set("2026-12-23", 57.5, 7), set("2026-12-24", 80, 5, "squat"), set("2026-12-27", 60, 8)];
  assert.deepEqual(log.lastTime(sets, "bench", "2026-12-27").map((s) => s.reps), [8, 7]);
  assert.deepEqual(log.lastTime(sets, "bench", "2026-12-16"), []);
});

test("the best set of a day is the heaviest, then the most reps", () => {
  const sets = [set("2026-12-23", 60, 6), set("2026-12-23", 60, 8), set("2026-12-23", 55, 12), set("2026-12-16", 50, 8)];
  assert.deepEqual(log.bestByDay(sets, "bench").map((s) => [s.weight, s.reps]), [[50, 8], [60, 8]]);
});

test("the record is the first day of the heaviest set", () => {
  const sets = [set("2026-12-26", 60, 8), set("2026-12-23", 60, 8), set("2026-12-21", 60, 7), set("2026-12-16", 50, 12)];
  assert.equal(log.record(log.bestByDay(sets, "bench"))?.date, "2026-12-23");
  assert.equal(log.record([]), undefined);
});

test("a backup can be read back, and a broken one is refused", () => {
  const data = { exercises: [{ id: "x", name: "Mine", part: "Legs" }, { id: "y", name: "Other" }], sets: [set("2026-12-23", 60, 8)] };
  assert.deepEqual(log.readBackup(JSON.stringify(data)), data);
  for (const bad of ["null", "{}", "[]", "x", JSON.stringify({ exercises: [], sets: [{ ...data.sets[0], reps: "8" }] }), JSON.stringify({ exercises: [], sets: [{ ...data.sets[0], date: "2026-02-30" }] })])
    assert.throws(() => log.readBackup(bad));
});
