const test = require("node:test");
const assert = require("node:assert/strict");
const { CATEGORIES, VERDICTS, CRITICAL_CAP } = require("../js/questions.js");
const Scoring = require("../js/scoring.js");

/** Pick, for every question, the option with the best (or worst) score. */
function pick(best) {
  const answers = {};
  for (const q of Scoring.QUESTIONS) {
    const scores = q.options.map((o) => o.score);
    const target = best ? Math.max(...scores) : Math.min(...scores);
    answers[q.id] = scores.indexOf(target);
  }
  return answers;
}

test("rubric is well formed", () => {
  const total = CATEGORIES.reduce((s, c) => s + c.weight, 0);
  assert.equal(total, 100, "category weights should sum to 100");
  const ids = Scoring.QUESTIONS.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, "question ids must be unique");
  for (const q of Scoring.QUESTIONS) {
    for (const o of q.options) {
      assert.ok(o.score >= 0 && o.score <= 4, `${q.id}: score out of range`);
      if (o.critical) assert.ok(o.flag, `${q.id}: critical option needs a flag`);
    }
  }
  for (let i = 1; i < VERDICTS.length; i++) {
    assert.ok(VERDICTS[i - 1].min > VERDICTS[i].min, "verdicts must be in descending order");
  }
});

test("best answers score 100 and say build it", () => {
  const r = Scoring.evaluate(pick(true));
  assert.equal(r.total, 100);
  assert.equal(r.verdict.id, "build");
  assert.equal(r.capped, false);
  assert.equal(r.risks.length, 0);
  assert.equal(r.strengths.length, CATEGORIES.length);
  assert.equal(r.nextSteps.length, 1);
});

test("worst answers score near 0 and say rethink it", () => {
  const r = Scoring.evaluate(pick(false));
  assert.ok(r.total <= 5, `expected near 0, got ${r.total}`);
  assert.equal(r.verdict.id, "rethink");
  assert.ok(r.risks.some((x) => x.critical));
  assert.equal(r.nextSteps.length, 3);
});

test("a critical flag caps an otherwise great score", () => {
  const answers = pick(true);
  const pay = Scoring.QUESTIONS.find((q) => q.id === "pay");
  answers.pay = pay.options.findIndex((o) => o.critical);
  const r = Scoring.evaluate(answers);
  assert.equal(r.capped, true);
  assert.equal(r.total, CRITICAL_CAP);
  assert.ok(r.uncappedTotal > CRITICAL_CAP);
  assert.equal(r.risks[0].critical, true);
  assert.notEqual(r.verdict.id, "build");
});

test("verdict thresholds", () => {
  assert.equal(Scoring.verdictFor(80).id, "build");
  assert.equal(Scoring.verdictFor(79).id, "validate");
  assert.equal(Scoring.verdictFor(65).id, "validate");
  assert.equal(Scoring.verdictFor(64).id, "risky");
  assert.equal(Scoring.verdictFor(49).id, "rethink");
  assert.equal(Scoring.verdictFor(0).id, "rethink");
});

test("sanitizeAnswers drops unknown ids and out-of-range values", () => {
  const clean = Scoring.sanitizeAnswers({ pain: 2, frequency: 99, bogus: 1, timing: "1", fit: -1 });
  assert.deepEqual(clean, { pain: 2 });
  assert.deepEqual(Scoring.sanitizeAnswers(null), {});
  assert.equal(Scoring.isComplete(clean), false);
});

test("answers survive the share-link array round trip", () => {
  const answers = pick(true);
  const arr = Scoring.answersToArray(answers);
  assert.equal(arr.length, Scoring.QUESTIONS.length);
  assert.deepEqual(Scoring.answersFromArray(arr), answers);
  assert.deepEqual(Scoring.answersFromArray("nope"), {});
});
