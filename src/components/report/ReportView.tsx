import { useMemo, useState } from "react";
import { evaluate } from "../../scoring/engine";
import type { Submission } from "../../scoring/types";
import { encodeSubmission } from "../../lib/share";
import { saveDraft } from "../../lib/storage";
import { href, navigate } from "../../lib/router";
import { BAND_COLOR, BandIcon, BandScale, Footer, Header } from "../ui";
import { Breakdown, Economics, Evidence, Gaps, Market, PathTo85, Plan, RiskMap, Scorecard, Swot } from "./Sections";

const RING = 2 * Math.PI * 52;

interface Props {
  submission: Submission;
  mode: "saved" | "shared" | "sample";
  id?: string;
  createdAt?: string;
}

export function ReportView({ submission, mode, id, createdAt }: Props) {
  const report = useMemo(() => evaluate(submission), [submission]);
  const [status, setStatus] = useState("");
  const colors = BAND_COLOR[report.band.id];
  const date = createdAt ? new Date(createdAt) : new Date();

  async function copyLink() {
    const url = `${location.origin}${location.pathname}${href({ name: "shared", data: encodeSubmission(submission) })}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied. Anyone with it can see this report.");
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  function editAnswers() {
    saveDraft({ submission, step: 1, editingId: mode === "saved" ? id : undefined });
    navigate({ name: "rate" });
  }

  const kpis: { label: string; value: React.ReactNode; note: string; text?: boolean }[] = [
    { label: "Overall score", value: <>{report.total}<span className="subtle" style={{ fontSize: 15, fontWeight: 500 }}> / 100</span></>,
      note: report.total >= 85 ? "In the top band" : `${85 - report.total} pts below Must build` },
    { label: "Confidence", value: `${report.confidence.pct}%`, note: `${report.confidence.level} · ${Math.round((report.confidence.counts.assumption / 28) * 100)}% assumptions` },
    { label: "Red flags", value: report.caps.length, note: report.capApplied ? `Score capped at ${report.total}` : report.caps.length ? "Score below the cap" : "No score cap applied" },
    { label: "Strongest", value: report.strongest.shortName, note: `${Math.round(report.strongest.score)} / 100`, text: true },
    { label: "Weakest", value: report.weakest.shortName, note: `${Math.round(report.weakest.score)} / 100 · ${report.weakest.missed.toFixed(1)} pts lost`, text: true },
  ];

  return (
    <>
      <Header>
        <span className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button type="button" className="btn btn-ghost" onClick={editAnswers}>{mode === "saved" ? "Edit answers" : "Start from these answers"}</button>
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>Export PDF</button>
          <button type="button" className="btn btn-primary" onClick={copyLink}>Copy share link</button>
        </span>
      </Header>

      <div className="container wide report">
        <nav className="toc" aria-label="Report sections">
          <p className="eyebrow" style={{ color: "var(--subtle)", margin: "0 0 8px 12px" }}>Report</p>
          {[
            ["summary", "Summary"], ["breakdown", "Score breakdown"], ["scorecard", "Scorecard table"],
            ["gaps", "Where points were lost"], ["evidence", "Evidence & confidence"], ["risks", "Risk map"],
            ["market", "Market size"], ["economics", "Unit economics"], ["swot", "SWOT"],
            ["plan", "30/60/90-day plan"], ["path", report.path ? "Path to 85" : "Top band"],
          ].map(([anchor, label]) => (
            <a key={anchor} href={`#${anchor}`} onClick={(e) => { e.preventDefault(); document.getElementById(anchor!)?.scrollIntoView({ behavior: "smooth" }); }}>{label}</a>
          ))}
          <a href={href({ name: "methodology" })}>Methodology</a>
        </nav>

        <main className="report-main">
          {mode === "shared" && (
            <p className="notice no-print">Someone shared this report with you. <a href={href({ name: "rate" })}>Rate your own idea</a></p>
          )}
          {mode === "sample" && (
            <p className="notice no-print">This is a sample report for an example idea. <a href={href({ name: "rate" })}>Rate your own idea</a></p>
          )}
          <p className="xs subtle" aria-live="polite">
            {mode === "sample" ? "Sample report" : "Report"} · {submission.name} · {date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
            {submission.inputs.signalCount ? ` · ${submission.inputs.signalCount.toLocaleString()} demand signals reported` : ""}
            {status ? ` · ${status}` : ""}
          </p>

          <section id="summary" className="card hero-score">
            <div className="ring">
              <svg viewBox="0 0 120 120" width="190" height="190" role="img" aria-label={`Score ${report.total} out of 100`}>
                <circle cx="60" cy="60" r="52" fill="none" stroke="var(--track)" strokeWidth="10" />
                <circle cx="60" cy="60" r="52" fill="none" stroke={colors.solid} strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={RING} strokeDashoffset={RING * (1 - report.total / 100)} />
              </svg>
              <div className="ring-label" aria-hidden="true">
                <span className="ring-value">{report.total}</span>
                <span className="small subtle">out of 100</span>
              </div>
            </div>
            <div style={{ flex: "1 1 380px", minWidth: 0 }}>
              <h1 style={{ fontSize: 36, marginBottom: 4, overflowWrap: "anywhere" }}>{submission.name}</h1>
              {submission.pitch && <p className="muted" style={{ marginBottom: 14 }}>{submission.pitch}</p>}
              <p className="verdict" style={{ background: colors.tint, color: colors.text }}>
                <BandIcon band={report.band.id} /> {report.band.label} ({report.band.min}–{report.band.max})
              </p>
              <p style={{ lineHeight: 1.6, color: "var(--ink-2)" }}>{report.summary}</p>
              {report.capApplied && (
                <p className="flag-box" style={{ marginTop: 14 }}>
                  <strong>Score capped.</strong> Without red flags this idea would score {Math.round(report.rawTotal)}.
                  Red flags: {report.caps.map((c) => c.reason).join("; ")}.
                </p>
              )}
              {report.gateApplied && (
                <p className="flag-box" style={{ marginTop: 14, background: "var(--accent-soft)", borderColor: "#C9CEF5" }}>
                  <strong>Shown as 84.</strong> This idea scores {Math.round(report.rawTotal)}, but "Must build" also needs:{" "}
                  {report.gates.filter((g) => !g.met).map((g) => g.label.toLowerCase()).join("; ")}.
                </p>
              )}
              <div style={{ marginTop: 20 }}><BandScale value={report.total} /></div>
            </div>
          </section>

          <section className="grid-auto" style={{ ["--min" as string]: "170px", gap: 12 }} aria-label="Key numbers">
            {kpis.map((k) => (
              <div key={k.label} className="card-sm">
                <p className="xs subtle">{k.label}</p>
                <p className={`kpi-value${k.text ? " text" : ""}`}>{k.value}</p>
                <p className="xs muted">{k.note}</p>
              </div>
            ))}
          </section>

          <Breakdown report={report} />
          <Scorecard report={report} />
          <Gaps report={report} />
          <Evidence report={report} />
          <RiskMap report={report} />
          <section className="grid-auto" style={{ ["--min" as string]: "340px", gap: 24 }}>
            <Market report={report} inputs={submission.inputs} />
            <Economics report={report} />
          </section>
          <Swot report={report} />
          <Plan report={report} />
          <PathTo85 report={report} />

          <p className="xs muted" style={{ lineHeight: 1.6 }}>
            How this was scored: 28 answers worth 0–4 points each, combined into 9 weighted criteria, then red-flag caps
            and top-band gates. <a href={href({ name: "methodology" })}>Read the full methodology</a>. This report is a
            structured thinking tool, not a prediction of success.
          </p>
          <p className="no-print"><a className="btn btn-ghost" href={href({ name: "rate" })} onClick={() => saveDraft(null)}>Rate another idea</a></p>
        </main>
      </div>
      <Footer />
    </>
  );
}
