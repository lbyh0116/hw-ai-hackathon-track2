import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { exerciseFor, matchesAnswer } from "../src/exercises.ts";

const chapters = JSON.parse(
  readFileSync(new URL("../desktop/course-nodes.json", import.meta.url)),
);
test("known examples match the hand-calculated results across all chapters", () => {
  const expected = {
    A2: "{3}",
    F3: "x<2",
    I2: "(-2,3]",
    F5: "3",
    I3: "(2,4)",
    I4: "4",
    E4: "2",
    T5: "4",
    TR2: "12",
    V4: "4",
    C2: "10",
    G2: "12",
    L1: "2",
    Q1: "12",
    N2: "17",
    D2: "7",
    K3: "10",
    P2: "1/4",
    S3: "4",
    A5: "4",
    F9: "1",
    I5: "4",
    E3: "3",
    TR3: "4",
    V1: "2",
    G10: "14",
    Q3: "2",
    N3: "30",
    D5: "-16",
    P4: "1/6",
    S4: "8/3",
  };
  for (const [node, answer] of Object.entries(expected)) {
    const exercise = exerciseFor(node, 0);
    assert.ok(matchesAnswer(exercise, answer), node);
    assert.ok(!matchesAnswer(exercise, "999"), node);
    assert.notEqual(exercise.prompt, exerciseFor(node, 1).prompt, node);
  }
  assert(
    chapters.every(({ nodes }) => nodes.some(([id]) => exerciseFor(id, 0))),
  );
  assert.equal(exerciseFor("M4", 0), undefined);
});

test("accepts equivalent probability formats and respects strict boundaries", () => {
  const probability = exerciseFor("P2", 0);
  for (const value of ["25%", "0.25", "１／４", "2/8"])
    assert(matchesAnswer(probability, value));
  for (const value of ["1/3", "1/0", "1+0.25"])
    assert(!matchesAnswer(probability, value));
  const range = exerciseFor("F3", 0);
  assert(matchesAnswer(range, "(-∞,2)"));
  assert(matchesAnswer(range, "2>x"));
  assert(!matchesAnswer(range, "x≤2"));
});
