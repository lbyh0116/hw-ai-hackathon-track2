import { test } from "node:test";
import assert from "node:assert/strict";
import { recordReview } from "../src/domain.ts";
const issue = { stage: 0, events: [], due: "2026-11-22" };
const pass = (p, day, variant = true) =>
  recordReview(p, { day, result: "pass", variant });
test("spaced independent reviews clear after a verified variant", () => {
  let p = pass(issue, "2026-11-22");
  assert.equal(p.due, "2026-11-23");
  p = pass(p, "2026-11-22");
  assert.equal(p.stage, 1);
  p = pass(p, "2026-11-23");
  assert.equal(p.due, "2026-11-26");
  p = pass(p, "2026-11-26");
  assert.equal(p.due, "2026-12-03");
  p = pass(p, "2026-12-03");
  assert.equal(p.stage, 4);
  assert.equal(
    recordReview(p, { day: "2026-12-04", result: "miss", variant: true }).stage,
    0,
  );
});
test("a hint delays the next eligible independent review", () => {
  const p = recordReview(issue, {
    day: "2026-11-22",
    result: "hint",
    variant: true,
  });
  assert.equal(pass(p, "2026-11-22").stage, 0);
});
