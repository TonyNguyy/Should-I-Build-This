/*
 * Pure scoring logic: Submission in, Report out. No DOM or storage access,
 * so it is easy to test and reuse.
 */
import {
  ALL_QUESTIONS,
  BANDS,
  CONFIDENCE_LEVELS,
  CRITERIA,
  EVIDENCE_LEVELS,
  GATES,
  MARGIN_FROM_ANSWER,
  MAX_OPTION_SCORE,
  STATUS_THRESHOLDS,
} from "./rubric";
import type {
  Band,
  CriterionId,
  EvidenceId,
  Level,
  NumericInputs,
  Option,
  Submission,
} from "./types";

export type Status = "strong" | "ok" | "weak";

export interface CriterionResult {
  id: CriterionId;
  name: string;
  shortName: string;
  weight: number;
  /** 0–100, unrounded */
  score: number;
  /** Points earned toward the overall score: score × weight / 100 */
  points: number;
  /** Points missed: weight × (100 − score) / 100 */
  missed: number;
  evidence?: EvidenceId;
  status: Status;
  answered: number;
  total: number;
}

export interface Risk {
  id: string;
  title: string;
  detail: string;
  likelihood: Level;
  impact: Level;
  critical: boolean;
}

export interface Gate {
  label: string;
  met: boolean;
}

export interface Confidence {
  pct: number;
  level: "High" | "Medium" | "Low";
  counts: Record<EvidenceId, number>;
}

export interface MarketSize {
  annualPrice: number;
  potentialCustomers?: number;
  segmentCustomers?: number;
  sharePct: number;
  tam?: number;
  sam?: number;
  som?: number;
}

export interface Economics {
  pricePerMonth: number;
  grossMargin: number;
  marginEntered: boolean;
  monthlyChurn?: number;
  cac?: number;
  ltv?: number;
  ltvToCac?: number;
  paybackMonths?: number;
  /** The same numbers if churn were twice as high. */
  doubleChurn?: { churn: number; ltv: number; ltvToCac?: number };
}

export interface PlanRow {
  phase: string;
  criterion: string;
  experiment: string;
  pass: string;
  stop: string;
  upTo: number;
}

export interface PathRow {
  criterion: string;
  now: number;
  target: number;
  gain: number;
}

export interface PathToTop {
  rows: PathRow[];
  newTotal: number;
  gatesToMeet: string[];
}

export interface Report {
  complete: boolean;
  criteria: CriterionResult[];
  /** Weighted sum before caps and gates, unrounded */
  rawTotal: number;
  /** The final score shown to the user */
  total: number;
  caps: { at: number; reason: string }[];
  capApplied: boolean;
  gates: Gate[];
  gateApplied: boolean;
  band: Band;
  confidence: Confidence;
  strongest: CriterionResult;
  weakest: CriterionResult;
  missedTotal: number;
  summary: string;
  risks: Risk[];
  swot: { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[] };
  plan: PlanRow[];
  path: PathToTop | null;
  market: MarketSize | null;
  economics: Economics | null;
}

const PHASES = ["Days 1–30", "Days 1–30", "Days 31–60", "Days 61–90"];

function chosenOption(questionId: string, answers: Record<string, number>): Option | undefined {
  const q = ALL_QUESTIONS.find((x) => x.id === questionId);
  const idx = answers[questionId];
  return q && Number.isInteger(idx) ? q.options[idx as number] : undefined;
}

export function statusFor(score: number): Status {
  if (score >= STATUS_THRESHOLDS.strong) return "strong";
  if (score >= STATUS_THRESHOLDS.ok) return "ok";
  return "weak";
}

export function bandFor(total: number): Band {
  return BANDS.find((b) => total >= b.min) ?? BANDS[BANDS.length - 1]!;
}

export function isComplete(sub: Submission): boolean {
  return (
    ALL_QUESTIONS.every((q) => chosenOption(q.id, sub.answers) !== undefined) &&
    CRITERIA.every((c) => sub.evidence[c.id] !== undefined)
  );
}

function positive(n: number | undefined): n is number {
  return typeof n === "number" && Number.isFinite(n) && n > 0;
}

export function computeConfidence(sub: Submission): Confidence {
  const counts = Object.fromEntries(EVIDENCE_LEVELS.map((e) => [e.id, 0])) as Record<EvidenceId, number>;
  let weighted = 0;
  let total = 0;
  for (const c of CRITERIA) {
    // A section with no evidence chosen counts as an assumption.
    const id = sub.evidence[c.id] ?? "assumption";
    const level = EVIDENCE_LEVELS.find((e) => e.id === id)!;
    counts[id] += c.questions.length;
    weighted += level.weight * c.questions.length;
    total += c.questions.length;
  }
  const pct = Math.round((weighted / total) * 100);
  const level = pct >= CONFIDENCE_LEVELS.high ? "High" : pct >= CONFIDENCE_LEVELS.medium ? "Medium" : "Low";
  return { pct, level, counts };
}

export function computeMarket(inputs: NumericInputs): MarketSize | null {
  if (!positive(inputs.pricePerMonth)) return null;
  if (!positive(inputs.potentialCustomers) && !positive(inputs.segmentCustomers)) return null;
  const annualPrice = inputs.pricePerMonth * 12;
  const sharePct = positive(inputs.targetSharePct) ? Math.min(inputs.targetSharePct, 100) : 2;
  const m: MarketSize = { annualPrice, sharePct };
  if (positive(inputs.potentialCustomers)) {
    m.potentialCustomers = inputs.potentialCustomers;
    m.tam = inputs.potentialCustomers * annualPrice;
  }
  if (positive(inputs.segmentCustomers)) {
    m.segmentCustomers = inputs.segmentCustomers;
    m.sam = inputs.segmentCustomers * annualPrice;
    m.som = (m.sam * sharePct) / 100;
  }
  return m;
}

export function computeEconomics(inputs: NumericInputs, answers: Record<string, number>): Economics | null {
  if (!positive(inputs.pricePerMonth)) return null;
  const marginEntered = positive(inputs.grossMarginPct);
  const marginAnswer = answers["margin"];
  const grossMargin = marginEntered
    ? Math.min(inputs.grossMarginPct!, 100) / 100
    : MARGIN_FROM_ANSWER[Number.isInteger(marginAnswer) ? (marginAnswer as 0 | 1 | 2 | 3) : 2] ?? 0.7;

  const e: Economics = { pricePerMonth: inputs.pricePerMonth, grossMargin, marginEntered };
  const monthlyGross = inputs.pricePerMonth * grossMargin;
  if (positive(inputs.cac)) {
    e.cac = inputs.cac;
    e.paybackMonths = inputs.cac / monthlyGross;
  }
  if (positive(inputs.monthlyChurnPct)) {
    e.monthlyChurn = Math.min(inputs.monthlyChurnPct, 100) / 100;
    e.ltv = monthlyGross / e.monthlyChurn;
    if (e.cac) e.ltvToCac = e.ltv / e.cac;
    const churn2 = Math.min(e.monthlyChurn * 2, 1);
    const ltv2 = monthlyGross / churn2;
    e.doubleChurn = { churn: churn2, ltv: ltv2, ltvToCac: e.cac ? ltv2 / e.cac : undefined };
  }
  return e;
}

/** The smallest realistic set of improvements that reaches 85 and meets the gates. */
export function computePath(criteria: CriterionResult[], confidencePct: number): PathToTop {
  const targets = new Map(criteria.map((c) => [c.id, c.score]));
  for (const c of criteria) {
    const min = c.id === "validation" ? Math.max(GATES.minValidationScore, GATES.minCriterionScore) : GATES.minCriterionScore;
    if (c.score < min) targets.set(c.id, min);
  }
  const totalOf = () => criteria.reduce((s, c) => s + (targets.get(c.id)! * c.weight) / 100, 0);
  const byMissed = [...criteria].sort((a, b) => b.missed - a.missed);

  for (const ceiling of [90, 100]) {
    for (const c of byMissed) {
      const need = 85 - totalOf();
      if (need <= 0) break;
      const t = targets.get(c.id)!;
      if (t >= ceiling) continue;
      targets.set(c.id, Math.min(ceiling, Math.ceil(t + (need * 100) / c.weight)));
    }
  }

  const rows = criteria
    .filter((c) => targets.get(c.id)! > c.score)
    .map((c) => {
      const target = targets.get(c.id)!;
      return { criterion: c.name, now: Math.round(c.score), target, gain: ((target - c.score) * c.weight) / 100 };
    })
    .sort((a, b) => b.gain - a.gain);

  const gatesToMeet: string[] = [];
  if (confidencePct < GATES.minConfidencePct) {
    gatesToMeet.push(`Confidence ${GATES.minConfidencePct}%+ (now ${confidencePct}%): back answers with usage data or revenue`);
  }
  return { rows, newTotal: Math.round(totalOf()), gatesToMeet };
}

export function evaluate(sub: Submission): Report {
  const { answers } = sub;
  const caps: { at: number; reason: string }[] = [];
  const riskByTitle = new Map<string, Risk>();
  const opportunities: string[] = [];

  const criteria: CriterionResult[] = CRITERIA.map((c) => {
    let sum = 0;
    let answered = 0;
    for (const q of c.questions) {
      const opt = chosenOption(q.id, answers);
      if (!opt) continue;
      answered += 1;
      sum += opt.score;
      if (opt.cap) caps.push(opt.cap);
      if (opt.risk) {
        const existing = riskByTitle.get(opt.risk.title);
        const severity = opt.risk.likelihood * opt.risk.impact;
        if (!existing || existing.likelihood * existing.impact < severity) {
          riskByTitle.set(opt.risk.title, { ...opt.risk, id: "", critical: false });
        }
      }
      if (opt.opportunity) opportunities.push(opt.opportunity);
    }
    const score = (sum / (c.questions.length * MAX_OPTION_SCORE)) * 100;
    return {
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      weight: c.weight,
      score,
      points: (score * c.weight) / 100,
      missed: ((100 - score) * c.weight) / 100,
      evidence: sub.evidence[c.id],
      status: statusFor(score),
      answered,
      total: c.questions.length,
    };
  });

  const confidence = computeConfidence(sub);
  const rawTotal = criteria.reduce((s, c) => s + c.points, 0);

  // 1. Red-flag caps
  let total = Math.round(rawTotal);
  const lowestCap = caps.length ? Math.min(...caps.map((c) => c.at)) : Infinity;
  const capApplied = total > lowestCap;
  if (capApplied) total = lowestCap;

  // 2. Top-band gates
  const validation = criteria.find((c) => c.id === "validation")!;
  const gates: Gate[] = [
    { label: `Every criterion scores at least ${GATES.minCriterionScore}`, met: criteria.every((c) => c.score >= GATES.minCriterionScore) },
    { label: `Validation & traction scores at least ${GATES.minValidationScore}`, met: validation.score >= GATES.minValidationScore },
    { label: `Confidence is ${GATES.minConfidencePct}% or more`, met: confidence.pct >= GATES.minConfidencePct },
  ];
  const gateApplied = total >= 85 && gates.some((g) => !g.met);
  if (gateApplied) total = 84;

  const band = bandFor(total);

  const market = computeMarket(sub.inputs);
  const economics = computeEconomics(sub.inputs, answers);

  // Risks: red flags first, then answer-driven and economics risks by severity.
  if (economics?.ltvToCac !== undefined && economics.ltvToCac < 3) {
    riskByTitle.set("Unit economics don't work yet", {
      id: "", title: "Unit economics don't work yet", critical: false, likelihood: 3, impact: 3,
      detail: `LTV : CAC is ${economics.ltvToCac.toFixed(1)} : 1, below the 3 : 1 benchmark.`,
    });
  }
  if (economics?.paybackMonths !== undefined && economics.paybackMonths > 12) {
    riskByTitle.set("Slow payback on acquisition cost", {
      id: "", title: "Slow payback on acquisition cost", critical: false, likelihood: 2, impact: 3,
      detail: `${economics.paybackMonths.toFixed(1)} months to earn back CAC, above the 12-month benchmark.`,
    });
  }
  const capRisks: Risk[] = caps.map((c) => ({
    id: "", title: c.reason, detail: `Red flag: caps your score at ${c.at}.`, likelihood: 3, impact: 3, critical: true,
  }));
  const risks = [
    ...capRisks,
    ...[...riskByTitle.values()].sort((a, b) => b.likelihood * b.impact - a.likelihood * a.impact || b.impact - a.impact),
  ]
    .slice(0, 6)
    .map((r, i) => ({ ...r, id: `R${i + 1}` }));

  const byScoreDesc = [...criteria].sort((a, b) => b.score - a.score || b.weight - a.weight);
  const byMissedDesc = [...criteria].sort((a, b) => b.missed - a.missed);
  const strongest = byScoreDesc[0]!;
  const weakest = [...criteria].sort((a, b) => a.score - b.score || b.weight - a.weight)[0]!;
  const missedTotal = criteria.reduce((s, c) => s + c.missed, 0);

  const ruleOf = (id: CriterionId) => CRITERIA.find((c) => c.id === id)!;
  const fmt = (c: CriterionResult) => `${c.shortName} ${Math.round(c.score)}`;

  const swot = {
    strengths: byScoreDesc.filter((c) => c.status === "strong").map((c) => `${ruleOf(c.id).strength} (${fmt(c)})`),
    weaknesses: [...criteria]
      .filter((c) => c.status === "weak")
      .sort((a, b) => a.score - b.score)
      .map((c) => `${ruleOf(c.id).weakness} (${fmt(c)})`),
    opportunities: [...new Set(opportunities)],
    threats: risks.filter((r) => r.impact === 3).slice(0, 4).map((r) => `${r.title} (${r.id})`),
  };

  const plan: PlanRow[] = byMissedDesc
    .filter((c) => c.missed >= 0.5)
    .slice(0, 4)
    .map((c, i) => {
      const exp = ruleOf(c.id).experiment;
      return { phase: PHASES[i]!, criterion: c.name, ...exp, upTo: c.missed };
    });

  const top2 = byMissedDesc.slice(0, 2);
  const strong2 = byScoreDesc.slice(0, 2);
  const summary =
    `Your strongest areas are ${strong2.map((c) => c.shortName).join(" and ")}. ` +
    `The score is held back most by ${top2.map((c) => c.shortName).join(" and ")}, ` +
    `which together cost ${top2.reduce((s, c) => s + c.missed, 0).toFixed(1)} points. ${band.next}`;

  const path = band.id === "must" ? null : computePath(criteria, confidence.pct);

  return {
    complete: isComplete(sub),
    criteria,
    rawTotal,
    total,
    caps,
    capApplied,
    gates,
    gateApplied,
    band,
    confidence,
    strongest,
    weakest,
    missedTotal,
    summary,
    risks,
    swot,
    plan,
    path,
    market,
    economics,
  };
}

export interface LiveEstimate {
  /** Estimated score out of 100 from the questions answered so far, or null if none are answered. */
  score: number | null;
  /** Total weight (out of 100) of the criteria that have at least one answer. */
  coveredWeight: number;
  answered: number;
  /** A red-flag cap that is lowering the estimate, if any. */
  cap?: { at: number; reason: string };
}

/**
 * A running estimate while the questionnaire is in progress: each criterion is scored on the
 * questions answered so far, and the weights are re-balanced over the criteria started.
 * Red-flag caps apply; the top-band gates only apply to the final report.
 */
export function liveEstimate(answers: Record<string, number>): LiveEstimate {
  let weighted = 0;
  let coveredWeight = 0;
  let answered = 0;
  let cap: LiveEstimate["cap"];
  for (const c of CRITERIA) {
    let sum = 0;
    let n = 0;
    for (const q of c.questions) {
      const opt = chosenOption(q.id, answers);
      if (!opt) continue;
      n += 1;
      sum += opt.score;
      if (opt.cap && (!cap || opt.cap.at < cap.at)) cap = opt.cap;
    }
    if (n === 0) continue;
    answered += n;
    coveredWeight += c.weight;
    weighted += (sum / (n * MAX_OPTION_SCORE)) * 100 * c.weight;
  }
  if (coveredWeight === 0) return { score: null, coveredWeight: 0, answered: 0 };
  let score = Math.round(weighted / coveredWeight);
  if (cap && score > cap.at) score = cap.at;
  else cap = undefined;
  return { score, coveredWeight, answered, cap };
}

/** The landing page's three-question gut check: option labels and their points (0–4). */
export const GUT_CHECK = [
  { id: "pain", text: "How painful is the problem?",
    options: [["Mild", 0], ["Noticeable", 1], ["Costs time or money", 3], ["Urgent", 4]] },
  { id: "evidence", text: "Best evidence people want it?",
    options: [["A hunch", 0], ["Positive chats", 1], ["Waitlist", 2], ["Pre-orders", 3], ["Revenue", 4]] },
  { id: "payer", text: "Who pays?",
    options: [["Unclear", 0], ["Free users", 1], ["Consumers", 2], ["Businesses", 4]] },
] as const satisfies readonly { id: string; text: string; options: readonly (readonly [string, number])[] }[];

/**
 * A rough preview from three answers (indexes into GUT_CHECK options). A mild problem or no
 * clear payer caps it at 54, matching the full rubric's red flags.
 */
export function gutCheck(picks: readonly number[]): { score: number; capped: boolean; band: Band } {
  const pts = GUT_CHECK.reduce((s, q, i) => s + (q.options[picks[i] ?? 0]?.[1] ?? 0), 0);
  let score = Math.round((pts / (GUT_CHECK.length * MAX_OPTION_SCORE)) * 100);
  const capped = picks[0] === 0 || picks[2] === 0;
  if (capped) score = Math.min(score, 54);
  return { score, capped, band: bandFor(score) };
}
