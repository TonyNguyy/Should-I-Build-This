import type { Report } from "../../scoring/engine";
import { EVIDENCE_LEVELS, GATES, STATUS_THRESHOLDS } from "../../scoring/rubric";
import type { NumericInputs } from "../../scoring/types";
import { count, money, pts } from "../../lib/format";
import { StatusBadge } from "../ui";

const EVIDENCE_COLORS: Record<string, { bg: string; ink: string }> = {
  assumption: { bg: "var(--ev-1)", ink: "#0B0B0B" },
  desk: { bg: "var(--ev-2)", ink: "#0B0B0B" },
  interviews: { bg: "var(--ev-3)", ink: "#FFFFFF" },
  data: { bg: "var(--ev-4)", ink: "#FFFFFF" },
  revenue: { bg: "var(--ev-5)", ink: "#FFFFFF" },
};

const evidenceLabel = (id?: string) => EVIDENCE_LEVELS.find((e) => e.id === id)?.label ?? "Not given";

export function Breakdown({ report }: { report: Report }) {
  return (
    <section id="breakdown" className="card">
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 20 }}>
        <h2 className="section-title">Score by criterion</h2>
        <p className="xs muted" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ display: "inline-block", width: 16, borderTop: "2px dashed var(--subtle)" }} />
          70 = Build threshold
        </p>
      </div>
      <div className="stack" style={{ gap: 14 }}>
        {report.criteria.map((c) => (
          <div key={c.id} className="bar-row" title={`${c.name}: ${Math.round(c.score)} / 100`}>
            <span>{c.name} <span className="subtle">· {c.weight}%</span></span>
            <span className="bar-track" role="img" aria-label={`${c.name}: ${Math.round(c.score)} out of 100`}>
              <span className="bar-fill" style={{ width: `${c.score}%`, background: "var(--series)" }} />
              <span className="threshold" style={{ left: "70%" }} />
            </span>
            <strong className="num">{Math.round(c.score)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Scorecard({ report }: { report: Report }) {
  return (
    <section id="scorecard">
      <h2 className="section-title" style={{ marginBottom: 12 }}>Scorecard</h2>
      <div className="table-wrap">
        <table className="t" style={{ minWidth: 820 }}>
          <thead>
            <tr>
              <th scope="col" style={{ width: "26%" }}>Criterion</th>
              <th scope="col" className="num" style={{ width: "9%" }}>Weight</th>
              <th scope="col" className="num" style={{ width: "9%" }}>Score</th>
              <th scope="col" className="num" style={{ width: "10%" }}>Points</th>
              <th scope="col" className="num" style={{ width: "10%" }}>Missed</th>
              <th scope="col" style={{ width: "20%" }}>Evidence</th>
              <th scope="col" style={{ width: "16%" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {report.criteria.map((c) => (
              <tr key={c.id}>
                <th scope="row">{c.name}</th>
                <td className="num">{c.weight}%</td>
                <td className="num">{Math.round(c.score)}</td>
                <td className="num" style={{ fontWeight: 600 }}>{pts(c.points)}</td>
                <td className="num" style={{ fontWeight: c.missed >= 4 ? 700 : 400 }}>{pts(c.missed)}</td>
                <td>{evidenceLabel(c.evidence)}</td>
                <td><StatusBadge status={c.status} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td className="num">100%</td>
              <td><br /></td>
              <td className="num">{pts(report.rawTotal)}</td>
              <td className="num">{pts(report.missedTotal)}</td>
              <td>Confidence {report.confidence.pct}%</td>
              <td>Score {report.total}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="xs muted" style={{ marginTop: 10 }}>
        Status: Strong = {STATUS_THRESHOLDS.strong}+, OK = {STATUS_THRESHOLDS.ok}–{STATUS_THRESHOLDS.strong - 1}, Weak = under {STATUS_THRESHOLDS.ok}. Points = score × weight.
      </p>
    </section>
  );
}

export function Gaps({ report }: { report: Report }) {
  const sorted = [...report.criteria].sort((a, b) => b.missed - a.missed);
  const max = sorted[0]!.missed || 1;
  const top2 = sorted.slice(0, 2).reduce((s, c) => s + c.missed, 0);
  const share = report.missedTotal > 0 ? Math.round((top2 / report.missedTotal) * 100) : 0;
  return (
    <section id="gaps" className="card">
      <h2 className="section-title">Where your {report.missedTotal.toFixed(1)} missing points are</h2>
      <p className="section-lead">
        Points missed = weight × (100 − score). The top two account for {share}% of the gap: that's where effort moves your score most.
      </p>
      <div className="stack" style={{ gap: 10 }}>
        {sorted.map((c) => (
          <div key={c.id} className="bar-row" title={`${c.name}: ${pts(c.missed)} points missed`}>
            <span>{c.name}</span>
            <span style={{ height: 14 }} role="img" aria-label={`${c.name}: ${pts(c.missed)} points missed`}>
              <span className="bar-fill" style={{ width: `${(c.missed / max) * 100}%`, minWidth: c.missed > 0 ? 3 : 0, background: "var(--gap)", borderRadius: "0 4px 4px 0" }} />
            </span>
            <strong className="num">{pts(c.missed)}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Evidence({ report }: { report: Report }) {
  const { counts, pct, level } = report.confidence;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const assumptionShare = Math.round((counts.assumption / total) * 100);
  const formula = EVIDENCE_LEVELS.filter((e) => counts[e.id] > 0).map((e) => `${counts[e.id]}×${e.weight}`).join(" + ");
  const weighted = EVIDENCE_LEVELS.reduce((s, e) => s + counts[e.id] * e.weight, 0);
  return (
    <section id="evidence" className="card">
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
        <h2 className="section-title">Evidence &amp; confidence</h2>
        <p className="small"><strong>{pct}%</strong> <span className="muted">· {level} (High needs {GATES.minConfidencePct}%)</span></p>
      </div>
      <p className="section-lead" style={{ marginTop: 6 }}>
        What backs up your {total} answers. {counts.assumption} of them ({assumptionShare}%) rest on assumptions.
      </p>
      <div className="stacked" role="img" aria-label={EVIDENCE_LEVELS.map((e) => `${e.label}: ${counts[e.id]}`).join(", ")}>
        {EVIDENCE_LEVELS.filter((e) => counts[e.id] > 0).map((e, i, arr) => (
          <span key={e.id} title={`${e.label}: ${counts[e.id]} answers`}
            style={{ flex: counts[e.id], background: EVIDENCE_COLORS[e.id]!.bg, color: EVIDENCE_COLORS[e.id]!.ink,
              borderRadius: arr.length === 1 ? 4 : i === 0 ? "4px 0 0 4px" : i === arr.length - 1 ? "0 4px 4px 0" : 0 }}>
            {counts[e.id]}
          </span>
        ))}
      </div>
      <div className="legend">
        {EVIDENCE_LEVELS.map((e) => (
          <span key={e.id}><i className="swatch" style={{ background: EVIDENCE_COLORS[e.id]!.bg }} />{e.label} (×{e.weight}){counts[e.id] === 0 ? ": none" : ""}</span>
        ))}
      </div>
      <p className="xs" style={{ marginTop: 16, padding: "12px 14px", background: "var(--bg)", borderRadius: 10 }}>
        <code>({formula}) ÷ {total} = {weighted.toFixed(1)} ÷ {total} = {pct}%</code>
      </p>
    </section>
  );
}

const CELL_TINT = (severity: number) =>
  severity >= 9 ? "#F6C9C0" : severity >= 6 ? "#FBE0DA" : severity >= 3 ? "#FDF1DC" : "#F3F4F6";

export function RiskMap({ report }: { report: Report }) {
  const impacts = [3, 2, 1] as const;
  const likelihoods = [1, 2, 3] as const;
  const impactLabel = { 3: "High impact", 2: "Medium", 1: "Low" };
  return (
    <section id="risks" className="card">
      <h2 className="section-title">Risk map</h2>
      <p className="section-lead">Risks drawn from your answers, placed by how likely they are and how much damage they'd do.</p>
      {report.risks.length === 0 ? (
        <p className="muted">No major risks flagged by your answers.</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 28 }}>
          <div className="risk-grid" role="img" aria-label="Risk matrix: likelihood across, impact down">
            {impacts.map((imp) => (
              <RowCells key={imp} label={impactLabel[imp]}>
                {likelihoods.map((lik) => (
                  <div key={lik} className="risk-cell" style={{ background: CELL_TINT(imp * lik) }}>
                    {report.risks.filter((r) => r.impact === imp && r.likelihood === lik).map((r) => (
                      <span key={r.id} className="risk-dot" title={r.title}>{r.id}</span>
                    ))}
                  </div>
                ))}
              </RowCells>
            ))}
            <span />
            <span className="muted" style={{ textAlign: "center" }}>Unlikely</span>
            <span className="muted" style={{ textAlign: "center" }}>Possible</span>
            <span className="muted" style={{ textAlign: "center" }}>Likely</span>
          </div>
          <ol className="stack small" style={{ flex: "1 1 320px", margin: 0, padding: 0, listStyle: "none", gap: 12, lineHeight: 1.45 }}>
            {report.risks.map((r) => (
              <li key={r.id}>
                <strong style={{ color: r.critical ? "#B42318" : undefined }}>{r.id} · {r.critical ? "Red flag: " : ""}{r.title}.</strong>{" "}
                <span className="muted">{r.detail}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

function RowCells({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="muted" style={{ display: "flex", alignItems: "center" }}>{label}</span>
      {children}
    </>
  );
}

export function Market({ report, inputs }: { report: Report; inputs: NumericInputs }) {
  const m = report.market;
  const max = m?.tam ?? m?.sam ?? 1;
  return (
    <section id="market" className="card">
      <h2 className="section-title">Market size</h2>
      {!m ? (
        <p className="small muted" style={{ marginTop: 8 }}>
          Add your price and customer counts (Market and Business model steps) to see TAM, SAM and SOM here.
        </p>
      ) : (
        <>
          <p className="xs muted" style={{ marginBottom: 20 }}>From your inputs: {money(m.annualPrice)} per customer per year</p>
          <div className="stack small" style={{ gap: 16 }}>
            {m.tam !== undefined && <MarketRow label="TAM" sub={`all potential customers (${count(m.potentialCustomers!)})`} value={m.tam} width={(m.tam / max) * 100} color="#9DC8F7" />}
            {m.sam !== undefined && <MarketRow label="SAM" sub={`customers you can reach (${count(m.segmentCustomers!)})`} value={m.sam} width={(m.sam / max) * 100} color="#338CED" />}
            {m.som !== undefined && <MarketRow label="SOM" sub={`${m.sharePct}% of SAM in 3 years (${count((m.segmentCustomers! * m.sharePct) / 100)})`} value={m.som} width={(m.som / max) * 100} color="#1757AC" />}
          </div>
          <p className="xs muted" style={{ marginTop: 18 }}>
            Bars to scale. {inputs.potentialCustomers && !inputs.segmentCustomers ? "Add the customers you can reach to see SAM and SOM. " : ""}
            Check your counts against a real source such as industry census data.
          </p>
        </>
      )}
    </section>
  );
}

function MarketRow({ label, sub, value, width, color }: { label: string; sub: string; value: number; width: number; color: string }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <span><strong>{label}</strong> · {sub}</span>
        <strong>{money(value)}</strong>
      </div>
      <span style={{ display: "block", marginTop: 6, height: 12, width: `${Math.max(width, 0.5)}%`, minWidth: 4, background: color, borderRadius: 4 }} />
    </div>
  );
}

export function Economics({ report }: { report: Report }) {
  const e = report.economics;
  return (
    <section id="economics" className="card">
      <h2 className="section-title">Unit economics</h2>
      {!e ? (
        <p className="small muted" style={{ marginTop: 8 }}>Add your monthly price in the Business model step to see lifetime value, CAC payback and LTV : CAC.</p>
      ) : (
        <>
          <p className="xs muted" style={{ marginBottom: 20 }}>
            From your inputs: {money(e.pricePerMonth)}/month, {Math.round(e.grossMargin * 100)}% gross margin
            {e.marginEntered ? "" : " (estimated from your answer)"}
            {e.monthlyChurn !== undefined ? `, ${+(e.monthlyChurn * 100).toFixed(2)}% monthly churn` : ""}
            {e.cac !== undefined ? `, ${money(e.cac)} CAC` : ""}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
            <Stat label="Lifetime value" value={e.ltv !== undefined ? money(e.ltv) : "Needs churn"} note={e.ltv !== undefined ? "price × margin ÷ churn" : "Add monthly churn"} />
            <Stat label="Acquisition cost" value={e.cac !== undefined ? money(e.cac) : "Not given"} note={e.cac !== undefined ? "From your input" : "Add CAC"} />
            <Stat label="LTV : CAC" value={e.ltvToCac !== undefined ? `${e.ltvToCac.toFixed(1)} : 1` : "–"}
              note={e.ltvToCac === undefined ? "Needs churn and CAC" : e.ltvToCac >= 3 ? "Above 3 : 1 benchmark" : "Below 3 : 1 benchmark"}
              tone={e.ltvToCac === undefined ? undefined : e.ltvToCac >= 3 ? "good" : "bad"} />
            <Stat label="CAC payback" value={e.paybackMonths !== undefined ? `${e.paybackMonths.toFixed(1)} mo` : "–"}
              note={e.paybackMonths === undefined ? "Needs CAC" : e.paybackMonths <= 12 ? "Under 12-month benchmark" : "Over 12-month benchmark"}
              tone={e.paybackMonths === undefined ? undefined : e.paybackMonths <= 12 ? "good" : "bad"} />
          </div>
          {e.doubleChurn && (
            <p className="xs muted" style={{ marginTop: 16 }}>
              Sensitivity: if churn were {+(e.doubleChurn.churn * 100).toFixed(2)}%, LTV would fall to {money(e.doubleChurn.ltv)}
              {e.doubleChurn.ltvToCac !== undefined ? ` and LTV : CAC to ${e.doubleChurn.ltvToCac.toFixed(1)} : 1` : ""}.
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: string; note: string; tone?: "good" | "bad" }) {
  return (
    <div className="stat">
      <p className="xs muted">{label}</p>
      <p className="stat-value">{value}</p>
      <p className={`xs ${tone === "good" ? "good-text" : tone === "bad" ? "bad-text" : "muted"}`} style={{ marginTop: 2 }}>{note}</p>
    </div>
  );
}

export function Swot({ report }: { report: Report }) {
  const blocks: [string, string[], string][] = [
    ["Strengths", report.swot.strengths, "No criterion scores 75+ yet."],
    ["Weaknesses", report.swot.weaknesses, "No criterion scores under 60."],
    ["Opportunities", report.swot.opportunities, "Your answers didn't point to a specific opening yet."],
    ["Threats", report.swot.threats, "No high-impact risks flagged."],
  ];
  return (
    <section id="swot" className="grid-auto" style={{ ["--min" as string]: "220px", gap: 12 }}>
      {blocks.map(([title, items, empty]) => (
        <div key={title} className="card-sm">
          <h3 style={{ fontSize: 17, marginBottom: 10 }}>{title}</h3>
          {items.length ? (
            <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6, color: "var(--ink-2)" }}>
              {items.map((i) => <li key={i}>{i}</li>)}
            </ul>
          ) : (
            <p className="small muted">{empty}</p>
          )}
        </div>
      ))}
    </section>
  );
}

export function Plan({ report }: { report: Report }) {
  if (!report.plan.length) return null;
  return (
    <section id="plan">
      <h2 className="section-title">30/60/90-day validation plan</h2>
      <p className="section-lead" style={{ marginBottom: 14 }}>Experiments aimed at your biggest point gaps, each with a pass mark and a signal to stop.</p>
      <div className="table-wrap">
        <table className="t" style={{ minWidth: 860 }}>
          <thead>
            <tr>
              <th scope="col" style={{ width: "11%" }}>When</th>
              <th scope="col" style={{ width: "30%" }}>Experiment</th>
              <th scope="col" style={{ width: "15%" }}>Criterion</th>
              <th scope="col" style={{ width: "17%" }}>Pass if</th>
              <th scope="col" style={{ width: "15%" }}>Stop if</th>
              <th scope="col" className="num" style={{ width: "12%" }}>Up to</th>
            </tr>
          </thead>
          <tbody>
            {report.plan.map((p) => (
              <tr key={p.criterion}>
                <th scope="row">{p.phase}</th>
                <td>{p.experiment}</td>
                <td>{p.criterion}</td>
                <td>{p.pass}</td>
                <td>{p.stop}</td>
                <td className="num" style={{ fontWeight: 600 }}>+{p.upTo.toFixed(1)} pts</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PathTo85({ report }: { report: Report }) {
  const path = report.path;
  if (!path) {
    return (
      <section id="path" className="card">
        <h2 className="section-title">You're in the top band</h2>
        <p className="section-lead">Your idea clears every gate. Keep the evidence coming as you build.</p>
      </section>
    );
  }
  const gain = path.rows.reduce((s, r) => s + r.gain, 0);
  return (
    <section id="path" className="card">
      <h2 className="section-title">Path to 85 (Must build)</h2>
      <p className="section-lead" style={{ marginBottom: 16 }}>
        One realistic combination that adds {gain.toFixed(2)} points and clears the criterion gates
        {report.capApplied ? ". Fix the red flags first: until then your score stays capped." : "."}
      </p>
      <div className="table-wrap">
        <table className="t" style={{ minWidth: 600 }}>
          <thead>
            <tr>
              <th scope="col" style={{ width: "40%" }}>Criterion</th>
              <th scope="col" className="num" style={{ width: "20%" }}>Now</th>
              <th scope="col" className="num" style={{ width: "20%" }}>Target</th>
              <th scope="col" className="num" style={{ width: "20%" }}>Points gained</th>
            </tr>
          </thead>
          <tbody>
            {path.rows.map((r) => (
              <tr key={r.criterion}>
                <th scope="row">{r.criterion}</th>
                <td className="num">{r.now}</td>
                <td className="num">{r.target}</td>
                <td className="num" style={{ fontWeight: 600 }}>+{pts(r.gain)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">New overall score</th>
              <td className="num">{Math.round(report.rawTotal)}</td>
              <td className="num">{path.newTotal}</td>
              <td className="num">+{pts(gain)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="small" style={{ marginTop: 16, fontWeight: 600 }}>Top-band gates</p>
      <ul className="chip-row" style={{ marginTop: 8 }}>
        {report.gates.map((g, i) => {
          // The first two gates are criterion minimums, which the targets above always meet.
          const state = g.met ? "Already met" : i < 2 ? "Covered by this plan" : "Still needed";
          return <li key={g.label}><strong>{state}:</strong> {g.label}</li>;
        })}
      </ul>
      {path.gatesToMeet.length > 0 && <p className="xs muted" style={{ marginTop: 10 }}>{path.gatesToMeet.join(". ")}.</p>}
    </section>
  );
}
