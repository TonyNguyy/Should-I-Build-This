/** 1 = low, 2 = medium, 3 = high */
export type Level = 1 | 2 | 3;

export type CriterionId =
  | "problem"
  | "market"
  | "validation"
  | "founder"
  | "solution"
  | "business"
  | "gtm"
  | "competition"
  | "feasibility";

export interface RiskTemplate {
  title: string;
  detail: string;
  likelihood: Level;
  impact: Level;
}

export interface Option {
  label: string;
  hint?: string;
  /** 0 (weak) to 4 (strong) */
  score: 0 | 1 | 2 | 3 | 4;
  /** A red flag that caps the overall score at this value. */
  cap?: { at: number; reason: string };
  /** A non-capping warning, shown in the report's risks. */
  risk?: RiskTemplate;
  /** Shown under Opportunities in the SWOT. */
  opportunity?: string;
}

export interface Question {
  id: string;
  text: string;
  options: Option[];
}

export interface Experiment {
  experiment: string;
  pass: string;
  stop: string;
}

export interface Criterion {
  id: CriterionId;
  name: string;
  shortName: string;
  /** Percentage of the overall score; all weights sum to 100. */
  weight: number;
  prompt: string;
  measures: string;
  weakLooksLike: string;
  strongLooksLike: string;
  basedOn: string;
  strength: string;
  weakness: string;
  experiment: Experiment;
  questions: Question[];
}

export type EvidenceId = "assumption" | "desk" | "interviews" | "data" | "revenue";

export interface EvidenceLevel {
  id: EvidenceId;
  label: string;
  weight: number;
}

export type BandId = "must" | "sprint" | "unproven" | "rework" | "dont";

export interface Band {
  id: BandId;
  min: number;
  max: number;
  label: string;
  meaning: string;
  next: string;
}

/** Optional numbers the user can enter for the market and unit-economics sections. */
export interface NumericInputs {
  potentialCustomers?: number;
  segmentCustomers?: number;
  targetSharePct?: number;
  signalCount?: number;
  pricePerMonth?: number;
  grossMarginPct?: number;
  monthlyChurnPct?: number;
  cac?: number;
}

/** Everything the user enters. */
export interface Submission {
  name: string;
  pitch: string;
  /** question id -> chosen option index */
  answers: Record<string, number>;
  /** criterion id -> evidence level backing that section */
  evidence: Partial<Record<CriterionId, EvidenceId>>;
  inputs: NumericInputs;
}
