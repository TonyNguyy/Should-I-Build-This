import { ALL_QUESTIONS, BANDS, CRITERIA, EVIDENCE_LEVELS, WHY_WE_ASK } from "./rubric";
import { bandFor, computeEconomics, computeMarket, evaluate, gutCheck, liveEstimate } from "./engine";
import { SAMPLE_SUBMISSION } from "./sample";
import { decodeSubmission, encodeSubmission } from "../lib/share";
import type { EvidenceId, Submission } from "./types";

function pick(best: boolean, evidence: EvidenceId = "revenue"): Submission {
  const answers: Record<string, number> = {};
  for (const q of ALL_QUESTIONS) {
    const scores: number[] = q.options.map((o) => o.score);
    answers[q.id] = scores.indexOf(best ? Math.max(...scores) : Math.min(...scores));
  }
  return {
    name: "Test idea",
    pitch: "",
    answers,
    evidence: Object.fromEntries(CRITERIA.map((c) => [c.id, evidence])),
    inputs: {},
  };
}

describe("rubric", () => {
  it("has weights that sum to 100 and 28 unique questions", () => {
    expect(CRITERIA.reduce((s, c) => s + c.weight, 0)).toBe(100);
    expect(ALL_QUESTIONS).toHaveLength(28);
    expect(new Set(ALL_QUESTIONS.map((q) => q.id)).size).toBe(28);
  });

  it("has every option scored 0–4 and bands covering 0–100 without gaps", () => {
    for (const q of ALL_QUESTIONS) for (const o of q.options) expect(o.score).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < BANDS.length; i++) expect(BANDS[i]!.max).toBe(BANDS[i - 1]!.min - 1);
    expect(BANDS[0]!.max).toBe(100);
    expect(BANDS[BANDS.length - 1]!.min).toBe(0);
  });
});

describe("evaluate", () => {
  it("gives the best answers with revenue evidence 100 and Must build", () => {
    const r = evaluate(pick(true));
    expect(r.total).toBe(100);
    expect(r.band.id).toBe("must");
    expect(r.confidence.pct).toBe(100);
    expect(r.gates.every((g) => g.met)).toBe(true);
    expect(r.path).toBeNull();
    expect(r.complete).toBe(true);
  });

  it("caps the worst answers and lands in Don't build", () => {
    const r = evaluate(pick(false, "assumption"));
    expect(r.total).toBeLessThan(10);
    expect(r.band.id).toBe("dont");
    expect(r.risks[0]!.critical).toBe(true);
    expect(r.confidence.pct).toBe(20);
  });

  it("caps an otherwise perfect idea that nobody would pay for at 54", () => {
    const sub = pick(true);
    sub.answers.payer = 0;
    const r = evaluate(sub);
    expect(r.rawTotal).toBeGreaterThan(90);
    expect(r.total).toBe(54);
    expect(r.capApplied).toBe(true);
    expect(r.band.id).toBe("rework");
  });

  it("shows 84 when the score is 85+ but confidence is below 70%", () => {
    const r = evaluate(pick(true, "interviews"));
    expect(r.confidence.pct).toBe(60);
    expect(r.gateApplied).toBe(true);
    expect(r.total).toBe(84);
    expect(r.band.id).toBe("sprint");
  });

  it("computes the confidence score as the evidence-weighted average", () => {
    const r = evaluate(SAMPLE_SUBMISSION);
    // 10 assumption, 8 desk, 6 interviews, 4 data answers
    expect(r.confidence.counts).toEqual({ assumption: 10, desk: 8, interviews: 6, data: 4, revenue: 0 });
    expect(r.confidence.pct).toBe(43);
    expect(r.confidence.level).toBe("Medium");
  });

  it("scores the sample idea in the validation-sprint band with a full report", () => {
    const r = evaluate(SAMPLE_SUBMISSION);
    expect(r.band.id).toBe("sprint");
    expect(r.missedTotal + r.rawTotal).toBeCloseTo(100);
    expect(r.plan.length).toBeGreaterThan(0);
    expect(r.risks.length).toBeGreaterThan(0);
    expect(r.path!.newTotal).toBeGreaterThanOrEqual(85);
    expect(r.market?.som).toBeGreaterThan(0);
    expect(r.economics?.ltvToCac).toBeGreaterThan(3);
  });

  it("finds a path to 85 that meets the criterion gates", () => {
    const r = evaluate(SAMPLE_SUBMISSION);
    const path = r.path!;
    for (const row of path.rows) expect(row.target).toBeGreaterThan(row.now - 1);
    const gtm = path.rows.find((x) => x.criterion === "Go-to-market");
    expect(gtm?.target ?? 100).toBeGreaterThanOrEqual(60);
  });
});

describe("bands", () => {
  it.each([
    [100, "must"], [85, "must"], [84, "sprint"], [70, "sprint"], [69, "unproven"],
    [55, "unproven"], [54, "rework"], [40, "rework"], [39, "dont"], [0, "dont"],
  ])("%i is %s", (score, id) => {
    expect(bandFor(score).id).toBe(id);
  });
});

describe("numbers", () => {
  it("computes unit economics", () => {
    const e = computeEconomics({ pricePerMonth: 99, grossMarginPct: 85, monthlyChurnPct: 3, cac: 450 }, {})!;
    expect(e.ltv).toBeCloseTo(2805);
    expect(e.ltvToCac).toBeCloseTo(6.23, 1);
    expect(e.paybackMonths).toBeCloseTo(5.35, 1);
    expect(e.doubleChurn!.ltv).toBeCloseTo(1402.5);
  });

  it("estimates margin from the answer when no number is entered", () => {
    const e = computeEconomics({ pricePerMonth: 10 }, { margin: 3 })!;
    expect(e.grossMargin).toBe(0.85);
    expect(e.marginEntered).toBe(false);
    expect(e.ltv).toBeUndefined();
  });

  it("computes market size and needs a price", () => {
    const m = computeMarket({ pricePerMonth: 99, potentialCustomers: 660000, segmentCustomers: 180000 })!;
    expect(m.tam).toBe(660000 * 1188);
    expect(m.som).toBeCloseTo(180000 * 1188 * 0.02);
    expect(computeMarket({ potentialCustomers: 5 })).toBeNull();
  });
});

describe("share links", () => {
  it("round-trips a submission, including unicode", () => {
    const sub = { ...SAMPLE_SUBMISSION, name: "Café ☕ <b>" };
    expect(decodeSubmission(encodeSubmission(sub))).toEqual(sub);
  });

  it("rejects or cleans malformed data", () => {
    expect(decodeSubmission("not-base64!!")).toBeNull();
    const bad = btoa(JSON.stringify({ v: 1, n: "x", a: [99, -5, "1"], e: [42], i: ["9", -1] }));
    const sub = decodeSubmission(bad)!;
    expect(sub.answers).toEqual({});
    expect(sub.evidence).toEqual({});
    expect(sub.inputs).toEqual({});
    expect(EVIDENCE_LEVELS).toHaveLength(5);
  });
});

describe("why we ask", () => {
  it("keeps every question to 5 options or fewer (keys A–E)", () => {
    for (const q of ALL_QUESTIONS) expect(q.options.length, q.id).toBeLessThanOrEqual(5);
  });

  it("has a reason for every question", () => {
    for (const q of ALL_QUESTIONS) expect(WHY_WE_ASK[q.id], q.id).toBeTruthy();
    expect(Object.keys(WHY_WE_ASK).length).toBe(ALL_QUESTIONS.length);
  });
});

describe("live estimate", () => {
  it("is empty before any answer", () => {
    expect(liveEstimate({}).score).toBeNull();
  });

  it("matches the final score once everything is answered (no cap or gate)", () => {
    const est = liveEstimate(SAMPLE_SUBMISSION.answers);
    expect(est.coveredWeight).toBe(100);
    expect(est.answered).toBe(28);
    expect(est.score).toBe(evaluate(SAMPLE_SUBMISSION).total);
  });

  it("scores only the criteria started", () => {
    // Problem: best answers on all three questions
    const est = liveEstimate({ pain: 3, frequency: 3, workaround: 3 });
    expect(est.coveredWeight).toBe(15);
    expect(est.score).toBeGreaterThan(80);
  });

  it("applies red-flag caps", () => {
    const capOption = CRITERIA[0]!.questions[0]!.options.findIndex((o) => o.cap);
    const answers: Record<string, number> = { ...SAMPLE_SUBMISSION.answers, pain: capOption };
    const est = liveEstimate(answers);
    expect(est.score).toBeLessThanOrEqual(54);
  });
});

describe("gut check", () => {
  it("scores the default picks at 75", () => {
    const r = gutCheck([2, 2, 3]);
    expect(r.score).toBe(75);
    expect(r.band.id).toBe("sprint");
  });

  it("caps a mild problem or unclear payer at 54", () => {
    expect(gutCheck([0, 4, 3]).score).toBeLessThanOrEqual(54);
    expect(gutCheck([3, 4, 0]).capped).toBe(true);
  });

  it("gives 100 for the strongest answers", () => {
    expect(gutCheck([3, 4, 3]).score).toBe(100);
  });
});
