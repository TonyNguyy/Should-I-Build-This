import { useEffect, useMemo, useState } from "react";
import { BANDS, CRITERIA } from "../scoring/rubric";
import { evaluate, GUT_CHECK, gutCheck } from "../scoring/engine";
import { SAMPLE_SUBMISSION } from "../scoring/sample";
import { href } from "../lib/router";
import { deleteReport, loadDraft, loadReports } from "../lib/storage";
import { prefersReducedMotion } from "../lib/motion";
import { BAND_COLOR, BandIcon, BandScale, Footer, Header } from "./ui";

const ROTATING_WORDS = ["building.", "funding.", "launching."];

/** Example ideas for the scrolling strip. Scores are illustrative, and labelled as such. */
const EXAMPLE_IDEAS: [string, number][] = [
  ["Bookkeeping assistant for food trucks", 78],
  ["Shift-swap app for restaurants", 72],
  ["Peer tutoring marketplace", 58],
  ["Carbon tracker for small firms", 66],
  ["Dog-walking subscription", 49],
  ["No-show predictor for clinics", 86],
  ["Camping gear rental", 61],
  ["Tax autopilot for freelancers", 81],
];

const CRITERIA_BLURBS: Record<string, string> = {
  problem: "Is the pain urgent, frequent and costly?",
  market: "A clear customer, real size, and why now.",
  validation: "Evidence beyond your own opinion.",
  founder: "Insight into the space and the ability to ship.",
  solution: "Clearly better than today's options.",
  business: "Who pays, and do the numbers work?",
  gtm: "A path to your first 100 customers.",
  competition: "A gap you can win and defend.",
  feasibility: "Time, cost and blockers to version one.",
};

/** Counts from 0 up to `target` once, easing out. Shows the final value at once if motion is reduced. */
function useCountUp(target: number, ms = 1600, delay = 300): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion() || typeof requestAnimationFrame === "undefined") {
      setValue(target);
      return;
    }
    let raf = 0;
    let start = 0;
    const tick = (t: number) => {
      if (!start) start = t + delay;
      const p = Math.min(Math.max((t - start) / ms, 0), 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms, delay]);
  return value;
}

export function Landing() {
  const sample = useMemo(() => evaluate(SAMPLE_SUBMISSION), []);
  const [reports, setReports] = useState(loadReports);
  const draft = useMemo(loadDraft, []);
  const count = useCountUp(sample.total);
  const previewRows = [...sample.criteria].sort((a, b) => b.score - a.score).filter((_, i, arr) => i < 2 || i >= arr.length - 2);
  const byMissed = [...sample.criteria].sort((a, b) => b.missed - a.missed);
  const biggestGap = byMissed[0]!;
  const topMissed = byMissed.slice(0, 5);
  const nextBand = [...BANDS].reverse().find((b) => b.min > sample.total);
  const ringLength = 2 * Math.PI * 52;
  const rateLabel = draft ? "Continue my rating" : "Rate my idea";

  return (
    <>
      <div className="hero-dark">
        <div className="hero-grid" aria-hidden="true" />
        <Header dark>
          <a href="#gut-check">Quick check</a>
          <a href={href({ name: "methodology" })}>Scoring criteria</a>
          <a href={href({ name: "sample" })}>Sample report</a>
          <a className="btn btn-light" href={href({ name: "rate" })}>{rateLabel}</a>
        </Header>

        <section className="container hero">
          <div className="hero-copy rise">
            <p className="pill-dark"><span className="live-dot" aria-hidden="true" />Free idea scorecard · 9 criteria · about 6 minutes</p>
            <h1>
              Know if your idea is worth{" "}
              <span className="visually-hidden">building.</span>
              <span className="rotator" aria-hidden="true">
                <span className="rotator-track">
                  {[...ROTATING_WORDS, ROTATING_WORDS[0]].map((w, i) => <span key={i}>{w}</span>)}
                </span>
              </span>
            </h1>
            <p className="lead">
              Answer 28 questions about the problem, market, evidence and team. Get a score out of 100, a clear
              verdict, and a full analysis report with exactly what to test next.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary btn-lg btn-glow" href={href({ name: "rate" })}>{draft ? rateLabel : "Rate my idea, free"}</a>
              <a className="btn btn-outline-light btn-lg" href={href({ name: "sample" })}>See a sample report</a>
            </div>
            <p className="small hero-note">No account needed · Answers stay in your browser · Export to PDF</p>
          </div>

          <div className="hero-visual">
            <p className="float-chip chip-a" aria-hidden="true">
              <strong style={{ color: "#B85414" }}>+{biggestGap.missed.toFixed(1)} pts</strong> available in {biggestGap.shortName}
            </p>
            <p className="float-chip chip-b" aria-hidden="true">
              Confidence <strong>{sample.confidence.pct}%</strong> · {sample.confidence.level}
            </p>
            <a className="preview rise rise-2" href={href({ name: "sample" })} aria-label={`Sample report: ${SAMPLE_SUBMISSION.name} scores ${sample.total}, ${sample.band.label}`}>
              <div className="preview-head">
                <div>
                  <p className="xs subtle">Sample report</p>
                  <h3 style={{ fontSize: 22, marginTop: 4 }}>{SAMPLE_SUBMISSION.name}</h3>
                </div>
                <span className="verdict xs" style={{ background: BAND_COLOR[sample.band.id].tint, color: BAND_COLOR[sample.band.id].text, margin: 0, padding: "6px 12px" }}>
                  {sample.band.label}
                </span>
              </div>
              <div className="preview-score">
                <div className="mini-ring">
                  <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="#EEF0F3" strokeWidth="11" />
                    <circle className="ring-arc" cx="60" cy="60" r="52" fill="none" stroke="var(--series)" strokeWidth="11" strokeLinecap="round"
                      strokeDasharray={ringLength} strokeDashoffset={ringLength * (1 - sample.total / 100)}
                      style={{ ["--ring-len" as string]: ringLength }} />
                  </svg>
                  <span className="mini-ring-value" aria-hidden="true">{count}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <BandScale value={sample.total} />
                  {nextBand && (
                    <p className="xs muted" style={{ marginTop: 10 }}>
                      {nextBand.min - sample.total} pts from <strong style={{ color: "var(--ink)" }}>{nextBand.label}</strong>
                    </p>
                  )}
                </div>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                {previewRows.map((c, i) => (
                  <div key={c.id} className="bar-row" style={{ gridTemplateColumns: "120px 1fr 30px" }}>
                    <span>{c.shortName}</span>
                    <span className="bar-track" style={{ height: 8 }}>
                      <span className="bar-fill grow" style={{ width: `${c.score}%`, background: "var(--series)", animationDelay: `${0.5 + i * 0.15}s` }} />
                    </span>
                    <strong className="num">{Math.round(c.score)}</strong>
                  </div>
                ))}
              </div>
            </a>
          </div>
        </section>
      </div>

      <main>
        <section className="ticker" aria-label="Example ideas with illustrative scores">
          <div className="ticker-track">
            {[...EXAMPLE_IDEAS, ...EXAMPLE_IDEAS].map(([name, score], i) => {
              const band = BANDS.find((b) => score >= b.min)!;
              return (
                <span key={i} className="ticker-item" aria-hidden={i >= EXAMPLE_IDEAS.length ? true : undefined}>
                  <BandIcon band={band.id} size={12} />
                  {name}
                  <strong>{score}</strong>
                </span>
              );
            })}
          </div>
          <p className="container xs subtle" style={{ marginTop: 10 }}>Example ideas with illustrative scores</p>
        </section>

        {reports.length > 0 && (
          <section className="container" style={{ paddingTop: 48 }} aria-labelledby="history-title">
            <h2 id="history-title" style={{ fontSize: 24, marginBottom: 14 }}>Your reports</h2>
            <ul className="stack" style={{ listStyle: "none", padding: 0, margin: 0, gap: 8 }}>
              {reports.map((r) => {
                const result = evaluate(r.submission);
                return (
                  <li key={r.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <a className="history-item" href={href({ name: "report", id: r.id })}>
                      <strong style={{ fontSize: 22, fontFamily: "var(--display)", minWidth: 44 }}>{result.total}</strong>
                      <span>
                        <strong style={{ display: "block" }}>{r.submission.name}</strong>
                        <span className="xs subtle">{result.band.label} · {new Date(r.createdAt).toLocaleDateString()}</span>
                      </span>
                      <BandIcon band={result.band.id} />
                    </a>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      aria-label={`Delete report for ${r.submission.name}`}
                      onClick={() => {
                        if (window.confirm(`Delete the report for "${r.submission.name}"?`)) {
                          deleteReport(r.id);
                          setReports(loadReports());
                        }
                      }}
                    >
                      Delete
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <GutCheck />

        <section className="band-section">
          <div className="container section-pad">
            <div className="section-head">
              <div style={{ maxWidth: 680 }}>
                <p className="eyebrow">What we measure</p>
                <h2 className="h2">9 criteria investors actually use</h2>
                <p className="muted" style={{ fontSize: 17 }}>
                  Weighted from the angel-investor Scorecard method, Y Combinator and Sequoia, re-balanced for ideas that haven't launched.
                </p>
              </div>
              <a href={href({ name: "methodology" })} style={{ fontWeight: 600 }}>How scoring works</a>
            </div>
            <div className="grid-auto" style={{ ["--min" as string]: "300px" }}>
              {CRITERIA.map((c) => (
                <div key={c.id} className="card-sm lift">
                  <p style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                    <strong>{c.name}</strong>
                    <span className="weight">{c.weight}%</span>
                  </p>
                  <p className="small subtle" style={{ margin: "6px 0 14px" }}>{CRITERIA_BLURBS[c.id] ?? c.prompt}</p>
                  <span className="weight-track"><span className="weight-fill" style={{ width: `${(c.weight / 15) * 100}%` }} /></span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container section-pad">
          <p className="eyebrow">How it works</p>
          <h2 className="h2" style={{ marginBottom: 40 }}>From idea to verdict in three steps</h2>
          <div className="steps">
            <div className="steps-line" aria-hidden="true"><span /></div>
            {[
              ["Describe your idea", "Name it, pitch it in a line, and add your pricing and market numbers if you have them."],
              ["Answer 28 questions", "For each section, say what backs you up, from a hunch to paying customers. Evidence sets your confidence."],
              ["Get your report", "Score, verdict, risk map, unit economics and a 30/60/90-day plan. Share it or export a PDF."],
            ].map(([title, text], i) => (
              <div key={title}>
                <p className="step-dot">{i + 1}</p>
                <h3 style={{ fontSize: 21, marginBottom: 8 }}>{title}</h3>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="band-section">
          <div className="container section-pad report-teaser">
            <div style={{ flex: "1 1 400px", minWidth: 0 }}>
              <p className="eyebrow">The report</p>
              <h2 className="h2">More than a number</h2>
              <p className="muted" style={{ fontSize: 17, marginBottom: 24 }}>
                Every report shows where your points went, how much rests on assumptions, and the exact experiments that would raise your score.
              </p>
              <ul className="check-list">
                {["Score breakdown", "Points-missed chart", "Risk map", "Market size (TAM, SAM, SOM)", "Unit economics", "30/60/90-day plan"].map((t) => (
                  <li key={t}>
                    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#EAECFB" /><path d="M5 9.5l2.5 2.5L13 6.5" stroke="#3F4FD8" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
                    {t}
                  </li>
                ))}
              </ul>
              <p style={{ marginTop: 28 }}><a className="btn btn-dark" href={href({ name: "sample" })}>Open the sample report</a></p>
            </div>
            <div className="card lift" style={{ flex: "1 1 460px", minWidth: 0, boxShadow: "0 18px 50px rgba(20,22,26,0.08)" }}>
              <p style={{ fontWeight: 700, fontFamily: "var(--display)", fontSize: 18 }}>Where the {sample.missedTotal.toFixed(1)} missing points are</p>
              <p className="xs subtle" style={{ marginBottom: 18 }}>Sample: {SAMPLE_SUBMISSION.name}</p>
              <div className="stack" style={{ gap: 10 }}>
                {topMissed.map((c, i) => (
                  <div key={c.id} className="bar-row" style={{ gridTemplateColumns: "130px 1fr 44px" }}>
                    <span>{c.shortName}</span>
                    <span style={{ height: 12 }}>
                      <span className="bar-fill grow" style={{ width: `${(c.missed / biggestGap.missed) * 100}%`, background: "var(--gap)", borderRadius: "0 4px 4px 0", animationDelay: `${0.2 + i * 0.15}s` }} />
                    </span>
                    <strong className="num">{c.missed.toFixed(2)}</strong>
                  </div>
                ))}
              </div>
              {sample.plan[0] && (
                <p className="small muted" style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--track)" }}>
                  Next test: <strong style={{ color: "var(--ink)" }}>{sample.plan[0].experiment}</strong>
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="container section-pad">
          <h2 className="h2">What your score means</h2>
          <p className="muted" style={{ fontSize: 17, marginBottom: 28 }}>Five clear verdicts, each with a next step.</p>
          <div className="grid-auto" style={{ ["--min" as string]: "200px", gap: 12 }}>
            {BANDS.map((b) => (
              <div key={b.id} className="card-sm band-card lift" style={{ ["--c" as string]: BAND_COLOR[b.id].solid }}>
                <p style={{ fontFamily: "var(--display)", fontWeight: 700, fontSize: 24 }}>{b.min}–{b.max}</p>
                <p style={{ fontWeight: 700, margin: "4px 0 6px", display: "flex", gap: 8, alignItems: "center" }}>
                  <BandIcon band={b.id} /> {b.label}
                </p>
                <p className="xs subtle">{b.next}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container" style={{ paddingBottom: 88 }}>
          <div className="cta-dark">
            <div className="hero-grid" aria-hidden="true" />
            <div style={{ position: "relative" }}>
              <h2 style={{ fontSize: "clamp(30px, 4vw, 44px)", marginBottom: 12, letterSpacing: "-0.02em" }}>Find out before you build.</h2>
              <p style={{ color: "#B7BCD8", fontSize: 18, maxWidth: 560, margin: "0 auto 30px" }}>
                Six minutes now can save you six months later. Free, private and no sign-up.
              </p>
              <a className="btn btn-light btn-lg" href={href({ name: "rate" })}>{rateLabel}</a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function GutCheck() {
  const [picks, setPicks] = useState<number[]>([2, 2, 3]);
  const result = gutCheck(picks);
  const color = BAND_COLOR[result.band.id];
  const note = result.capped
    ? "A red flag caps this preview: a mild problem or no clear payer holds most ideas back, however strong the rest."
    : result.score >= 70
      ? "A strong start. The full rating checks your market, team, competition and unit economics too."
      : "Some gaps to close. The full report shows exactly which experiments would raise your score.";

  return (
    <section id="gut-check" className="container section-pad gut-check">
      <div style={{ flex: "1 1 520px", minWidth: 0 }}>
        <p className="eyebrow">Try it now</p>
        <h2 className="h2">60-second gut check</h2>
        <p className="muted" style={{ fontSize: 17, marginBottom: 28 }}>
          Three of the questions that move your score most. Tap an answer and watch your preview change.
        </p>
        <div className="stack" style={{ gap: 24 }}>
          {GUT_CHECK.map((q, qi) => (
            <div key={q.id} role="radiogroup" aria-labelledby={`gc-${q.id}`}>
              <p id={`gc-${q.id}`} style={{ fontWeight: 600, marginBottom: 10 }}>{q.text}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {q.options.map(([label], oi) => (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={picks[qi] === oi}
                    className="pill-btn"
                    onClick={() => setPicks((p) => p.map((v, i) => (i === qi ? oi : v)))}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="gut-result" aria-live="polite">
        <div>
          <p className="small" style={{ color: "#A3A9C7" }}>Your preview</p>
          <p style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 6 }}>
            <span className="gut-score">{result.score}</span>
            <span style={{ fontSize: 18, color: "#A3A9C7" }}>/ 100</span>
          </p>
          <p className="verdict" style={{ background: color.tint, color: color.text, marginTop: 14 }}>
            <BandIcon band={result.band.id} /> {result.band.label}
          </p>
          <div className="gut-track"><span style={{ width: `${result.score}%`, background: color.solid }} /></div>
          <p style={{ marginTop: 16, color: "#C5CAE3", lineHeight: 1.55 }}>{note}</p>
        </div>
        <div>
          <a className="btn btn-light" style={{ width: "100%" }} href={href({ name: "rate" })}>Get the full 28-question report</a>
          <p className="xs" style={{ marginTop: 10, color: "#A3A9C7", textAlign: "center" }}>
            A rough preview from 3 questions. The full rating weighs 9 criteria.
          </p>
        </div>
      </div>
    </section>
  );
}
