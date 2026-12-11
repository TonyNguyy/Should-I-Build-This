import type { Submission } from "./types";

/** The ShiftSwap example used for "See a sample report". Indexes refer to options in rubric.ts. */
export const SAMPLE_SUBMISSION: Submission = {
  name: "ShiftSwap",
  pitch: "An app that lets restaurant staff swap shifts without texting the manager.",
  answers: {
    pain: 2, frequency: 3, workaround: 3,
    customer: 2, size: 3, timing: 2, growth: 2,
    interviews: 2, signal: 2, topthree: 1, pay: 1,
    insight: 3, build: 3, commitment: 2, coverage: 3,
    better: 2, switching: 2, timetovalue: 1,
    payer: 3, pricing: 1, margin: 2,
    channel: 2, cycle: 2, tested: 1,
    landscape: 3, moat: 1,
    mvp: 3, regulatory: 1,
  },
  evidence: {
    problem: "interviews",
    market: "desk",
    validation: "data",
    founder: "assumption",
    solution: "interviews",
    business: "assumption",
    gtm: "assumption",
    competition: "desk",
    feasibility: "desk",
  },
  inputs: {
    potentialCustomers: 660000,
    segmentCustomers: 180000,
    targetSharePct: 2,
    signalCount: 142,
    pricePerMonth: 99,
    grossMarginPct: 85,
    monthlyChurnPct: 3,
    cac: 450,
  },
};
