/*
 * Share links: the whole submission is packed into the URL hash, so a shared
 * report needs no server. Everything is validated on the way back in.
 */
import { ALL_QUESTIONS, CRITERIA, EVIDENCE_LEVELS } from "../scoring/rubric";
import type { NumericInputs, Submission } from "../scoring/types";

const INPUT_KEYS: (keyof NumericInputs)[] = [
  "potentialCustomers", "segmentCustomers", "targetSharePct", "signalCount",
  "pricePerMonth", "grossMarginPct", "monthlyChurnPct", "cac",
];

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(data: string): string {
  const b64 = data.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeSubmission(sub: Submission): string {
  const payload = {
    v: 1,
    n: sub.name,
    p: sub.pitch,
    a: ALL_QUESTIONS.map((q) => sub.answers[q.id] ?? -1),
    e: CRITERIA.map((c) => EVIDENCE_LEVELS.findIndex((l) => l.id === sub.evidence[c.id])),
    i: INPUT_KEYS.map((k) => sub.inputs[k] ?? null),
  };
  return toBase64Url(JSON.stringify(payload));
}

/** Returns null for anything malformed. */
export function decodeSubmission(data: string): Submission | null {
  try {
    const raw = JSON.parse(fromBase64Url(data));
    if (!raw || raw.v !== 1 || typeof raw.n !== "string" || !Array.isArray(raw.a)) return null;
    return sanitizeSubmission({
      name: raw.n,
      pitch: typeof raw.p === "string" ? raw.p : "",
      answers: Object.fromEntries(ALL_QUESTIONS.map((q, i) => [q.id, raw.a[i]])),
      evidence: Object.fromEntries(
        CRITERIA.map((c, i) => [c.id, EVIDENCE_LEVELS[Array.isArray(raw.e) ? raw.e[i] : -1]?.id])
      ),
      inputs: Object.fromEntries(INPUT_KEYS.map((k, i) => [k, Array.isArray(raw.i) ? raw.i[i] : undefined])),
    } as Submission);
  } catch {
    return null;
  }
}

/** Drop unknown keys, out-of-range answers and non-numeric inputs. */
export function sanitizeSubmission(sub: Submission): Submission {
  const answers: Record<string, number> = {};
  for (const q of ALL_QUESTIONS) {
    const v = sub.answers?.[q.id];
    if (Number.isInteger(v) && (v as number) >= 0 && (v as number) < q.options.length) answers[q.id] = v as number;
  }
  const evidence: Submission["evidence"] = {};
  for (const c of CRITERIA) {
    const v = sub.evidence?.[c.id];
    if (EVIDENCE_LEVELS.some((l) => l.id === v)) evidence[c.id] = v;
  }
  const inputs: NumericInputs = {};
  for (const k of INPUT_KEYS) {
    const v = sub.inputs?.[k];
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) inputs[k] = v;
  }
  return {
    name: String(sub.name ?? "").slice(0, 80),
    pitch: String(sub.pitch ?? "").slice(0, 280),
    answers,
    evidence,
    inputs,
  };
}
