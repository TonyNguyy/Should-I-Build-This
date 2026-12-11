import { useEffect, useRef, useState } from "react";
import { CRITERIA, EVIDENCE_LEVELS } from "../scoring/rubric";
import type { Criterion, CriterionId, NumericInputs, Submission } from "../scoring/types";
import { loadDraft, saveDraft, saveReport } from "../lib/storage";
import { href, navigate } from "../lib/router";
import { Header } from "./ui";

const EMPTY: Submission = { name: "", pitch: "", answers: {}, evidence: {}, inputs: {} };
const STEP_COUNT = CRITERIA.length + 1;

interface NumberFieldDef {
  key: keyof NumericInputs;
  label: string;
  hint: string;
  placeholder: string;
}

/** Optional numbers asked on specific steps; they power the market and unit-economics sections. */
const NUMBER_FIELDS: Partial<Record<CriterionId, { title: string; fields: NumberFieldDef[] }>> = {
  market: {
    title: "Market numbers (optional, used for market sizing)",
    fields: [
      { key: "potentialCustomers", label: "Total potential customers", hint: "Everyone who could buy (TAM)", placeholder: "e.g. 660000" },
      { key: "segmentCustomers", label: "Customers you can reach", hint: "Your realistic segment (SAM)", placeholder: "e.g. 180000" },
      { key: "targetSharePct", label: "Share you could win in 3 years (%)", hint: "Defaults to 2%", placeholder: "2" },
    ],
  },
  validation: {
    title: "Your numbers (optional)",
    fields: [
      { key: "signalCount", label: "How many sign-ups, pre-orders or users?", hint: "Shown in your report", placeholder: "e.g. 142" },
    ],
  },
  business: {
    title: "Pricing and costs (optional, used for unit economics)",
    fields: [
      { key: "pricePerMonth", label: "Price per customer per month ($)", hint: "Needed for market size and economics", placeholder: "e.g. 99" },
      { key: "grossMarginPct", label: "Gross margin (%)", hint: "Revenue left after direct costs", placeholder: "e.g. 85" },
      { key: "monthlyChurnPct", label: "Customers lost per month (%)", hint: "Monthly churn", placeholder: "e.g. 3" },
      { key: "cac", label: "Cost to acquire a customer ($)", hint: "CAC", placeholder: "e.g. 450" },
    ],
  },
};

function isStepComplete(sub: Submission, step: number): boolean {
  if (step === 0) return sub.name.trim().length > 0;
  const c = CRITERIA[step - 1]!;
  return c.questions.every((q) => Number.isInteger(sub.answers[q.id])) && sub.evidence[c.id] !== undefined;
}

export function Questionnaire() {
  const [initial] = useState(loadDraft);
  const [sub, setSub] = useState<Submission>(initial?.submission ?? EMPTY);
  const [step, setStep] = useState(Math.min(initial?.step ?? 0, STEP_COUNT - 1));
  const [editingId] = useState(initial?.editingId);
  const [maxStep, setMaxStep] = useState(() => {
    let m = 0;
    while (m < STEP_COUNT - 1 && isStepComplete(initial?.submission ?? EMPTY, m)) m++;
    return Math.max(m, initial?.step ?? 0);
  });
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Auto-save the draft on every change.
  useEffect(() => {
    saveDraft({ submission: sub, step, editingId });
  }, [sub, step, editingId]);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const answered = CRITERIA.reduce((n, c) => n + c.questions.filter((q) => Number.isInteger(sub.answers[q.id])).length, 0);

  function goTo(next: number) {
    setMissing(new Set());
    setError("");
    setStep(next);
    setMaxStep((m) => Math.max(m, next));
    window.scrollTo(0, 0);
  }

  function next() {
    if (step === 0) {
      if (!sub.name.trim()) {
        setError("Please give your idea a name.");
        document.getElementById("idea-name")?.focus();
        return;
      }
    } else {
      const c = CRITERIA[step - 1]!;
      const miss = new Set(c.questions.filter((q) => !Number.isInteger(sub.answers[q.id])).map((q) => q.id));
      if (!sub.evidence[c.id]) miss.add("evidence");
      if (miss.size) {
        setMissing(miss);
        setError(`Please answer the ${miss.size === 1 ? "highlighted question" : `${miss.size} highlighted questions`}.`);
        const first = [...miss][0]!;
        document.querySelector<HTMLInputElement>(`input[name="${first}"]`)?.focus();
        return;
      }
    }
    if (step < STEP_COUNT - 1) {
      goTo(step + 1);
    } else {
      const clean = { ...sub, name: sub.name.trim(), pitch: sub.pitch.trim() };
      const saved = saveReport(clean, editingId);
      saveDraft(null);
      navigate({ name: "report", id: saved.id });
    }
  }

  const setAnswer = (qid: string, idx: number) => {
    setSub((s) => ({ ...s, answers: { ...s.answers, [qid]: idx } }));
    setMissing((m) => { const n = new Set(m); n.delete(qid); return n; });
  };
  const setInput = (key: keyof NumericInputs, raw: string) => {
    const v = raw === "" ? undefined : Number(raw);
    setSub((s) => ({ ...s, inputs: { ...s.inputs, [key]: v !== undefined && Number.isFinite(v) && v >= 0 ? v : undefined } }));
  };

  const criterion = step > 0 ? CRITERIA[step - 1]! : null;
  const isLast = step === STEP_COUNT - 1;

  return (
    <>
      <Header>
        <span className="small subtle">{sub.name ? <>Rating: <strong style={{ color: "var(--ink)" }}>{sub.name}</strong> · </> : null}Saved automatically</span>
        <a className="btn btn-ghost" href={href({ name: "home" })}>Save &amp; exit</a>
      </Header>
      <div className="progress-track" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${((step + 1) / STEP_COUNT) * 100}%` }} />
      </div>

      <div className="container wizard">
        <aside className="card-sm wizard-nav" aria-label="Sections">
          <p className="xs subtle">Step {step + 1} of {STEP_COUNT} · {answered} of 28 answered</p>
          <p style={{ fontWeight: 600, margin: "4px 0 12px" }}>Sections</p>
          <ol>
            {["Your idea", ...CRITERIA.map((c) => c.name)].map((label, i) => {
              const done = isStepComplete(sub, i);
              return (
                <li key={label}>
                  <button type="button" disabled={i > maxStep} aria-current={i === step ? "step" : undefined} onClick={() => goTo(i)}>
                    <StepIcon done={done && i !== step} current={i === step} />
                    {label}
                    <span className="visually-hidden">{done ? " (complete)" : ""}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        <main className="wizard-main">
          <form
            className="card"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              next();
            }}
          >
            {criterion ? (
              <CriterionStep
                criterion={criterion}
                sub={sub}
                missing={missing}
                headingRef={headingRef}
                onAnswer={setAnswer}
                onEvidence={(id) => {
                  setSub((s) => ({ ...s, evidence: { ...s.evidence, [criterion.id]: id } }));
                  setMissing((m) => { const n = new Set(m); n.delete("evidence"); return n; });
                }}
                onInput={setInput}
              />
            ) : (
              <>
                <p className="eyebrow">Step 1 · Your idea</p>
                <h1 ref={headingRef} tabIndex={-1}>What's your idea?</h1>
                <p className="muted">Give it a name and describe it in one sentence.</p>
                <label className="field-label" htmlFor="idea-name">Idea name</label>
                <input id="idea-name" className="input" maxLength={80} autoComplete="off" placeholder="e.g. ShiftSwap"
                  value={sub.name} onChange={(e) => setSub({ ...sub, name: e.target.value })} />
                <label className="field-label" htmlFor="idea-pitch">One-line description <span className="subtle" style={{ fontWeight: 400 }}>(optional)</span></label>
                <textarea id="idea-pitch" className="input" rows={3} maxLength={280}
                  placeholder="e.g. An app that lets restaurant staff swap shifts without texting the manager."
                  value={sub.pitch} onChange={(e) => setSub({ ...sub, pitch: e.target.value })} />
              </>
            )}

            <p className="error" role="alert">{error}</p>
            <div className="wizard-footer">
              {step === 0 ? (
                <a className="btn btn-ghost" href={href({ name: "home" })}>Cancel</a>
              ) : (
                <button type="button" className="btn btn-ghost" onClick={() => goTo(step - 1)}>Back</button>
              )}
              <button type="submit" className="btn btn-primary">
                {isLast ? "See my report" : `Next: ${CRITERIA[step]!.name}`}
              </button>
            </div>
          </form>
        </main>
      </div>
    </>
  );
}

function StepIcon({ done, current }: { done: boolean; current: boolean }) {
  if (done) {
    return (
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <circle cx="9" cy="9" r="9" fill="#0AAC23" />
        <path d="M5 9.5l2.5 2.5L13 6.5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="8" fill="none" stroke={current ? "#3F4FD8" : "#C2C6D0"} strokeWidth="2" />
      {current && <circle cx="9" cy="9" r="3.5" fill="#3F4FD8" />}
    </svg>
  );
}

interface StepProps {
  criterion: Criterion;
  sub: Submission;
  missing: Set<string>;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onAnswer: (qid: string, idx: number) => void;
  onEvidence: (id: Submission["evidence"][CriterionId]) => void;
  onInput: (key: keyof NumericInputs, raw: string) => void;
}

function CriterionStep({ criterion: c, sub, missing, headingRef, onAnswer, onEvidence, onInput }: StepProps) {
  const stepIndex = CRITERIA.indexOf(c) + 2;
  const numbers = NUMBER_FIELDS[c.id];
  return (
    <>
      <p className="eyebrow">{c.name} · {c.weight}% of score</p>
      <h1 ref={headingRef} tabIndex={-1}>{c.prompt}</h1>
      <p className="muted" style={{ marginBottom: 28 }}>
        Pick the answer that's true today, not what you hope will be true.
      </p>

      {c.questions.map((q, qi) => (
        <fieldset key={q.id} className={missing.has(q.id) ? "missing" : undefined}>
          <legend>{stepIndex - 1}.{qi + 1} {q.text}</legend>
          <div className="options">
            {q.options.map((o, oi) => (
              <label key={o.label} className="option">
                <input type="radio" name={q.id} checked={sub.answers[q.id] === oi} onChange={() => onAnswer(q.id, oi)} />
                <span>
                  {o.label}
                  {o.hint && <span className="option-hint">{o.hint}</span>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      {numbers && (
        <div className="numbers">
          <p style={{ fontWeight: 600, fontSize: 15 }}>{numbers.title}</p>
          <div className="numbers-grid">
            {numbers.fields.map((f) => (
              <div key={f.key}>
                <label className="field-label" htmlFor={`n-${f.key}`}>{f.label}</label>
                <input id={`n-${f.key}`} className="input" type="number" min={0} step="any" inputMode="decimal"
                  placeholder={f.placeholder} aria-describedby={`h-${f.key}`}
                  value={sub.inputs[f.key] ?? ""} onChange={(e) => onInput(f.key, e.target.value)} />
                <span id={`h-${f.key}`} className="xs subtle">{f.hint}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <fieldset className={`evidence-box${missing.has("evidence") ? " missing" : ""}`} style={{ marginBottom: 0 }}>
        <legend>What backs up your answers on this page?</legend>
        <p className="xs subtle" style={{ marginTop: 6 }}>This doesn't change your score. It sets your report's confidence level.</p>
        <div className="chips">
          {EVIDENCE_LEVELS.map((e) => (
            <label key={e.id} className="chip">
              <input type="radio" name="evidence" checked={sub.evidence[c.id] === e.id} onChange={() => onEvidence(e.id)} />
              {e.label}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
