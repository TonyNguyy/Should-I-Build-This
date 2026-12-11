import { useEffect, useRef, useState } from "react";
import { CRITERIA, EVIDENCE_LEVELS, MAX_OPTION_SCORE, WHY_WE_ASK } from "../scoring/rubric";
import { bandFor, computeConfidence, evaluate, liveEstimate } from "../scoring/engine";
import type { Criterion, CriterionId, NumericInputs, Submission } from "../scoring/types";
import { loadDraft, saveDraft, saveReport } from "../lib/storage";
import { href, navigate } from "../lib/router";
import { BAND_COLOR, BandIcon, Header } from "./ui";
import { prefersReducedMotion } from "../lib/motion";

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
  const stepAnswered = criterion ? criterion.questions.filter((q) => Number.isInteger(sub.answers[q.id])).length : sub.name.trim() ? 1 : 0;
  const stepTotal = criterion ? criterion.questions.length : 1;

  // Keyboard shortcuts: A–E (or 1–5) answer the focused question, or the first unanswered one.
  useEffect(() => {
    if (!criterion) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && (t as HTMLInputElement).type !== "radio"))) return;
      const k = e.key.toLowerCase();
      const idx = "abcde".indexOf(k) >= 0 ? "abcde".indexOf(k) : "12345".indexOf(k);
      if (idx < 0 || k === "") return;
      const focusedQ = t?.closest<HTMLElement>("[data-question]")?.dataset.question;
      const q = criterion.questions.find((x) => x.id === focusedQ)
        ?? criterion.questions.find((x) => !Number.isInteger(sub.answers[x.id]));
      if (!q || idx >= q.options.length) return;
      e.preventDefault();
      setAnswer(q.id, idx);
      // Move on to the next question (or the evidence picker) so the next key answers it.
      const qi = criterion.questions.indexOf(q);
      const nextQ = criterion.questions[qi + 1];
      const target = nextQ
        ? document.querySelector<HTMLInputElement>(`input[name="${nextQ.id}"]:checked`) ?? document.querySelector<HTMLInputElement>(`input[name="${nextQ.id}"]`)
        : document.querySelector<HTMLInputElement>('input[name="evidence"]:checked') ?? document.querySelector<HTMLInputElement>('input[name="evidence"]');
      target?.focus({ preventScroll: true });
      target?.closest("fieldset")?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [criterion, sub.answers]);

  return (
    <>
      <Header>
        <span className="small subtle save-note">
          {sub.name ? <>Rating <strong style={{ color: "var(--ink)" }}>{sub.name}</strong> · </> : null}
          <SavedIcon /> Saved in this browser
        </span>
        <a className="btn btn-ghost" href={href({ name: "home" })}>Save &amp; exit</a>
      </Header>
      <div className="container wide">
        <div className="segments-progress" role="progressbar" aria-label="Progress" aria-valuemin={1} aria-valuemax={STEP_COUNT} aria-valuenow={step + 1} aria-valuetext={`Step ${step + 1} of ${STEP_COUNT}`}>
          {Array.from({ length: STEP_COUNT }, (_, i) => (
            <span key={i}>
              <span style={{ width: i < step ? "100%" : i === step ? `${Math.max(stepAnswered / stepTotal, 0.08) * 100}%` : "0%" }} />
            </span>
          ))}
        </div>
      </div>

      <div className="container wide wizard">
        <aside className="card-sm wizard-nav" aria-label="Sections">
          <p className="xs subtle">Step {step + 1} of {STEP_COUNT}</p>
          <p style={{ fontWeight: 600, margin: "2px 0 12px" }}>{answered} of 28 questions answered</p>
          <ol>
            {[{ name: "Your idea", weight: 0 }, ...CRITERIA].map((c, i) => {
              const done = isStepComplete(sub, i) && i !== step;
              return (
                <li key={c.name}>
                  <button type="button" disabled={i > maxStep} aria-current={i === step ? "step" : undefined} onClick={() => goTo(i)}>
                    <span className={`step-badge${done ? " done" : i === step ? " current" : ""}`} aria-hidden="true">{done ? "✓" : i + 1}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>{c.name}</span>
                    {c.weight > 0 && <span className="xs subtle" style={{ fontWeight: 500 }}>{c.weight}%</span>}
                    <span className="visually-hidden">{done ? " (complete)" : ""}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>

        <main className="wizard-main">
          <form
            className="card rise"
            key={step}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              next();
            }}
            onKeyDown={(e) => {
              const t = e.target as HTMLElement;
              if (e.key === "Enter" && t instanceof HTMLInputElement && t.type === "radio") {
                e.preventDefault();
                next();
              }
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
                <ScoringNote>Your name and description label your report. They are never scored, so write them however you like.</ScoringNote>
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
              {criterion && <span className="xs subtle key-tip">Tip: press A–{"ABCDE"[Math.max(...criterion.questions.map((q) => q.options.length)) - 1]} to answer, Enter for next</span>}
              <button type="submit" className="btn btn-primary btn-glow-soft">
                {isLast ? "See my report" : `Next: ${CRITERIA[step]!.name}`}
              </button>
            </div>
          </form>
        </main>

        <LivePanel sub={sub} criterion={criterion} />
      </div>
    </>
  );
}

function SavedIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ verticalAlign: "-2px" }}>
      <circle cx="7" cy="7" r="7" fill="#0AAC23" />
      <path d="M4 7.3l2 2 4-4.3" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function ScoringNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="scoring-note">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
        <circle cx="10" cy="10" r="10" fill="#3F4FD8" />
        <rect x="9" y="8.5" width="2" height="6" rx="1" fill="#fff" />
        <circle cx="10" cy="6" r="1.2" fill="#fff" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

function LivePanel({ sub, criterion }: { sub: Submission; criterion: Criterion | null }) {
  const est = liveEstimate(sub.answers);
  const confidence = computeConfidence(sub);
  const band = est.score !== null ? bandFor(est.score) : null;
  const color = band ? BAND_COLOR[band.id] : null;
  const section = criterion ? evaluate(sub).criteria.find((c) => c.id === criterion.id)! : null;

  return (
    <aside className="live-panel" aria-label="Live estimate">
      <div className="live-card" aria-live="polite">
        <p className="xs" style={{ color: "#A3A9C7" }}>Live estimate</p>
        {est.score !== null && band && color ? (
          <>
            <p style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 4 }}>
              <span className="live-score">{est.score}</span>
              <span style={{ color: "#A3A9C7" }}>/ 100</span>
            </p>
            <p className="verdict xs" style={{ background: color.tint, color: color.text, margin: "12px 0 0", padding: "6px 12px" }}>
              <BandIcon band={band.id} size={14} /> {band.label}
            </p>
            <div className="gut-track" style={{ height: 8, marginTop: 16 }}><span style={{ width: `${est.score}%`, background: color.solid }} /></div>
            {est.cap && <p className="xs" style={{ marginTop: 10, color: "#FBDCCB" }}>Capped at {est.cap.at}: {est.cap.reason.toLowerCase()}.</p>}
            <p className="xs" style={{ marginTop: 12, color: "#A3A9C7", lineHeight: 1.5 }}>
              Based on the {est.answered} of 28 questions answered so far. Your final score appears at the end.
            </p>
          </>
        ) : (
          <p style={{ marginTop: 8, color: "#C5CAE3" }}>Your estimate appears here as soon as you answer the first question.</p>
        )}
      </div>

      {section && criterion && (
        <div className="card-sm">
          <p style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <strong>This section</strong>
            <span style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 22 }}>{Math.round(section.score)}</span>
          </p>
          <div className="bar-track" style={{ height: 8, marginTop: 10 }}>
            <span className="bar-fill live-bar" style={{ width: `${section.score}%`, background: "var(--series)" }} />
            <span className="threshold" style={{ left: "70%" }} />
          </div>
          <p className="xs subtle" style={{ marginTop: 6, textAlign: "right" }}>Target 70</p>
          <p className="small muted" style={{ marginTop: 10 }}>
            Adds <strong style={{ color: "var(--ink)" }}>{section.points.toFixed(1)}</strong> of {criterion.weight} points.{" "}
            <strong style={{ color: "#B85414" }}>{section.missed.toFixed(1)}</strong> still available here.
          </p>
        </div>
      )}

      <div className="card-sm">
        <p style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <strong>Report confidence</strong>
          <strong>{confidence.pct}%</strong>
        </p>
        <div className="bar-track" style={{ height: 8, marginTop: 10 }}>
          <span className="bar-fill live-bar" style={{ width: `${confidence.pct}%`, background: "var(--ev-4)" }} />
        </div>
        <p className="small muted" style={{ marginTop: 10 }}>
          {confidence.level}. Sections without evidence count as assumptions; stronger proof raises it.
        </p>
      </div>
    </aside>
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
  const numbers = NUMBER_FIELDS[c.id];
  return (
    <>
      <div className="step-head">
        <p className="eyebrow">{c.name}</p>
        <span className="weight-pill">{c.weight}% of your score</span>
      </div>
      <h1 ref={headingRef} tabIndex={-1}>{c.prompt}</h1>
      <p className="muted" style={{ fontSize: 16 }}>
        Pick the answer that's true today, not what you expect next month.
      </p>
      <ScoringNote>
        <strong>How this is scored:</strong> each choice is worth 0 to 4 points under a fixed rubric. Text you type, like
        your pitch, is never scored; it only labels your report. <a href={href({ name: "methodology" })} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>See the full rubric</a>
      </ScoringNote>

      {c.questions.map((q, qi) => {
        const sel = sub.answers[q.id];
        const isAnswered = Number.isInteger(sel);
        const best = isAnswered && q.options[sel!]?.score === MAX_OPTION_SCORE;
        const long = q.options.some((o) => o.hint || o.label.length > 28);
        return (
          <fieldset key={q.id} className={missing.has(q.id) ? "missing" : undefined} data-question={q.id}>
            <div className="q-meta">
              <span>Question {qi + 1} of {c.questions.length}</span>
              <span className={best ? "good-text" : isAnswered ? "q-answered" : undefined}>
                {best ? "Strongest answer" : isAnswered ? "Answered" : "Not answered"}
              </span>
            </div>
            <legend>{q.text}</legend>
            {WHY_WE_ASK[q.id] && (
              <details className="why">
                <summary>Why we ask</summary>
                <p>{WHY_WE_ASK[q.id]}</p>
              </details>
            )}
            <div className={long ? "options" : "options options-grid"}>
              {q.options.map((o, oi) => (
                <label key={o.label} className="option">
                  <input type="radio" name={q.id} value={oi} checked={sel === oi} onChange={() => onAnswer(q.id, oi)} />
                  <span className="key" aria-hidden="true">{"ABCDE"[oi]}</span>
                  <span>
                    {o.label}
                    {o.hint && <span className="option-hint">{o.hint}</span>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}

      {numbers && (
        <div className="numbers">
          <p style={{ fontWeight: 600, fontSize: 15 }}>{numbers.title}</p>
          <p className="xs subtle" style={{ marginTop: 2 }}>Not scored: these numbers feed your report's market and economics sections.</p>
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
        <legend>What backs up your answers in this section?</legend>
        <p className="xs subtle" style={{ marginTop: 6 }}>From weakest to strongest proof. This doesn't change your score; it sets your report's confidence.</p>
        <div className="evidence-scale">
          {EVIDENCE_LEVELS.map((e, i) => (
            <label key={e.id} className="ev-option">
              <input type="radio" name="evidence" checked={sub.evidence[c.id] === e.id} onChange={() => onEvidence(e.id)} />
              <span className="ev-swatch" style={{ background: `var(--ev-${i + 1})` }} aria-hidden="true" />
              {e.label}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
