import { useMemo, useState } from "react";
import { BANDS, CRITERIA } from "../scoring/rubric";
import { evaluate } from "../scoring/engine";
import { SAMPLE_SUBMISSION } from "../scoring/sample";
import { href } from "../lib/router";
import { deleteReport, loadDraft, loadReports } from "../lib/storage";
import { BAND_COLOR, BandIcon, BandScale, Footer, Header } from "./ui";

export function Landing() {
  const sample = useMemo(() => evaluate(SAMPLE_SUBMISSION), []);
  const [reports, setReports] = useState(loadReports);
  const draft = useMemo(loadDraft, []);
  const previewRows = [...sample.criteria].sort((a, b) => b.weight - a.weight).slice(0, 4);
  const biggestGap = [...sample.criteria].sort((a, b) => b.missed - a.missed)[0]!;

  return (
    <>
      <Header />
      <main>
        <section className="container hero">
          <div>
            <p className="pill">Free startup idea scorecard · 9 criteria · about 6 minutes</p>
            <h1>Know if your idea is worth building, before you build it.</h1>
            <p className="lead">
              Answer 28 questions about your problem, market, evidence and team. Get a score out of 100, a clear
              verdict, and a full analysis report showing where you're strong, where you're exposed, and what to
              test next.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <a className="btn btn-primary btn-lg" href={href({ name: "rate" })}>
                {draft ? "Continue my rating" : "Rate my idea"}
              </a>
              <a className="btn btn-ghost btn-lg" href={href({ name: "sample" })}>See a sample report</a>
            </div>
            <p className="small subtle" style={{ marginTop: 16 }}>No account needed. Your answers stay in your browser.</p>
          </div>

          <div className="preview" aria-label="Sample report preview">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
              <div>
                <p className="xs subtle">Sample report</p>
                <h3 style={{ fontSize: 22, marginTop: 4 }}>{SAMPLE_SUBMISSION.name}</h3>
              </div>
              <span className="verdict xs" style={{ background: BAND_COLOR[sample.band.id].tint, color: BAND_COLOR[sample.band.id].text, margin: 0, padding: "6px 12px" }}>
                {sample.band.label}
              </span>
            </div>
            <p style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "20px 0 4px" }}>
              <span style={{ fontFamily: "var(--display)", fontSize: 64, fontWeight: 700, lineHeight: 1 }}>{sample.total}</span>
              <span className="subtle" style={{ fontSize: 18 }}>/ 100</span>
            </p>
            <div style={{ margin: "12px 0 20px" }}><BandScale value={sample.total} /></div>
            <div className="stack" style={{ gap: 10 }}>
              {previewRows.map((c) => (
                <div key={c.id} className="bar-row" style={{ gridTemplateColumns: "140px 1fr 32px" }}>
                  <span>{c.shortName}</span>
                  <span className="bar-track" style={{ height: 8 }}>
                    <span className="bar-fill" style={{ width: `${c.score}%`, background: "var(--series)" }} />
                  </span>
                  <strong className="num">{Math.round(c.score)}</strong>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--track)" }}>
              Biggest opportunity: <strong style={{ color: "var(--ink)" }}>{biggestGap.shortName} (+{biggestGap.missed.toFixed(1)} pts available)</strong>
            </p>
          </div>
        </section>

        {reports.length > 0 && (
          <section className="container" style={{ paddingBottom: 48 }} aria-labelledby="history-title">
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

        <section className="container" style={{ paddingBottom: 56 }}>
          <h2 style={{ fontSize: 32, marginBottom: 8 }}>Scored on 9 criteria investors actually use</h2>
          <p className="muted" style={{ fontSize: 17, maxWidth: 760, marginBottom: 28 }}>
            Weights are adapted from the Scorecard valuation method used by angel investors, Y Combinator's
            application questions and Sequoia's pitch framework, re-balanced for ideas that haven't launched yet.
          </p>
          <div className="grid-auto" style={{ ["--min" as string]: "260px" }}>
            {CRITERIA.map((c) => (
              <div key={c.id} className="card-sm">
                <p style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                  <span>{c.name}</span>
                  <span style={{ color: "var(--accent)" }}>{c.weight}%</span>
                </p>
                <p className="small subtle" style={{ marginTop: 6 }}>{c.prompt}</p>
              </div>
            ))}
          </div>
          <p style={{ marginTop: 20 }}><a href={href({ name: "methodology" })} style={{ fontWeight: 600 }}>See the full scoring criteria and bands</a></p>
        </section>

        <section style={{ background: "var(--surface)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
          <div className="container" style={{ paddingTop: 56, paddingBottom: 56 }}>
            <h2 style={{ fontSize: 32, marginBottom: 28 }}>How it works</h2>
            <div className="grid-auto" style={{ ["--min" as string]: "280px", gap: 32 }}>
              {[
                ["Describe your idea", "Name it, pitch it in one line, and add your market and pricing numbers if you have them."],
                ["Answer 28 questions", "For each section, say what backs up your answers, from a hunch to paying customers. Evidence raises your confidence score."],
                ["Get your report", "Score, verdict, breakdown, risk map, unit economics and a 30/60/90-day validation plan. Share it or save it as a PDF."],
              ].map(([title, text], i) => (
                <div key={title}>
                  <p className="step-num">{i + 1}</p>
                  <h3 style={{ fontSize: 20, marginBottom: 6 }}>{title}</h3>
                  <p className="muted">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container" style={{ paddingTop: 56, paddingBottom: 56 }}>
          <h2 style={{ fontSize: 32, marginBottom: 20 }}>What your score means</h2>
          <div className="grid-auto" style={{ ["--min" as string]: "200px", gap: 12 }}>
            {BANDS.map((b) => (
              <div key={b.id} className="card-sm band-card" style={{ ["--c" as string]: BAND_COLOR[b.id].solid }}>
                <p style={{ fontWeight: 700, fontSize: 20 }}>{b.min}–{b.max}</p>
                <p style={{ fontWeight: 600, marginTop: 4, display: "flex", gap: 8, alignItems: "center" }}>
                  <BandIcon band={b.id} /> {b.label}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
