import { BANDS, CONFIDENCE_LEVELS, CRITERIA, EVIDENCE_LEVELS, GATES } from "../scoring/rubric";
import { href } from "../lib/router";
import { BandIcon, BandScale, Footer, Header } from "./ui";

const EVIDENCE_COLORS = ["var(--ev-1)", "var(--ev-2)", "var(--ev-3)", "var(--ev-4)", "var(--ev-5)"];

export function Methodology() {
  const caps = CRITERIA.flatMap((c) => c.questions.flatMap((q) => q.options.filter((o) => o.cap).map((o) => o.cap!)))
    .sort((a, b) => a.at - b.at);
  const totalQuestions = CRITERIA.reduce((n, c) => n + c.questions.length, 0);

  return (
    <>
      <Header />
      <main className="container stack" style={{ gap: 48, paddingTop: 48, paddingBottom: 64 }}>
        <section>
          <p className="eyebrow" style={{ marginBottom: 8 }}>Methodology</p>
          <h1 style={{ fontSize: 44, marginBottom: 12 }}>How we score your idea</h1>
          <p className="muted" style={{ fontSize: 18, lineHeight: 1.6, maxWidth: 820 }}>
            Every idea is scored out of 100 across 9 weighted criteria. The criteria and weights are drawn from
            frameworks that early-stage investors use, adjusted for ideas that haven't launched. Three rules keep
            the score honest: red flags cap it, the top band has minimum requirements, and a separate confidence
            score shows how much of it is backed by evidence.
          </p>
        </section>

        <section className="grid-auto">
          {[
            ["1 · Answer score", `Each of the ${totalQuestions} answers is worth 0–4 points, from "no evidence of this" to "strong evidence of this".`, ""],
            ["2 · Criterion score", "Its answers' points, scaled to 0–100.", "(sum of points ÷ max points) × 100"],
            ["3 · Overall score", "Weighted sum of the 9 criteria.", "Σ (criterion score × weight)"],
            ["4 · Rules applied", "Red-flag caps, then top-band gates. Confidence is reported beside the score and never changes it.", ""],
          ].map(([title, text, formula]) => (
            <div key={title} className="card-sm">
              <p style={{ fontWeight: 700, color: "var(--accent)", marginBottom: 8 }}>{title}</p>
              <p className="small muted">{text}</p>
              {formula && <code className="xs" style={{ display: "block", marginTop: 6 }}>{formula}</code>}
            </div>
          ))}
        </section>

        <section>
          <h2 style={{ fontSize: 28, marginBottom: 6 }}>The 9 criteria</h2>
          <p className="muted" style={{ marginBottom: 20 }}>What each criterion measures, what weak and strong answers look like, and where it comes from.</p>
          <div className="table-wrap">
            <table className="t" style={{ minWidth: 960 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "17%" }}>Criterion</th>
                  <th scope="col" className="num" style={{ width: "7%" }}>Weight</th>
                  <th scope="col" className="num" style={{ width: "8%" }}>Questions</th>
                  <th scope="col" style={{ width: "22%" }}>What we measure</th>
                  <th scope="col" style={{ width: "15%" }}>Scores 0 (weak)</th>
                  <th scope="col" style={{ width: "15%" }}>Scores 4 (strong)</th>
                  <th scope="col" style={{ width: "16%" }}>Based on</th>
                </tr>
              </thead>
              <tbody>
                {CRITERIA.map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.name}</th>
                    <td className="num" style={{ fontWeight: 700 }}>{c.weight}%</td>
                    <td className="num">{c.questions.length}</td>
                    <td>{c.measures}</td>
                    <td>{c.weakLooksLike}</td>
                    <td>{c.strongLooksLike}</td>
                    <td>{c.basedOn}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td className="num">100%</td>
                  <td className="num">{totalQuestions}</td>
                  <td><br /></td><td><br /></td><td><br /></td><td><br /></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="xs subtle" style={{ marginTop: 12, lineHeight: 1.5 }}>
            Why these weights: the Scorecard method gives team 30% and opportunity size 25% for funded startups.
            Before launch, evidence of demand matters as much as the team, so team is cut to 15% and Validation is
            added at 15%. Problem severity gets 15% because a weak problem sinks most ideas regardless of execution.
            These weights are a judgment informed by those frameworks, not a statistical model of startup outcomes.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: 28, marginBottom: 6 }}>Score bands</h2>
          <p className="muted" style={{ marginBottom: 20 }}>Your final score, after red-flag caps and gates, falls into one of five bands.</p>
          <div style={{ marginBottom: 20 }}><BandScale solid /></div>
          <div className="table-wrap">
            <table className="t" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "11%" }}>Score</th>
                  <th scope="col" style={{ width: "22%" }}>Verdict</th>
                  <th scope="col" style={{ width: "33%" }}>What it means</th>
                  <th scope="col" style={{ width: "34%" }}>What to do next</th>
                </tr>
              </thead>
              <tbody>
                {BANDS.map((b) => (
                  <tr key={b.id}>
                    <th scope="row" style={{ fontSize: 16 }}>{b.min}–{b.max}</th>
                    <td><span className="status" style={{ fontWeight: 700, whiteSpace: "normal" }}><BandIcon band={b.id} />{b.label}</span></td>
                    <td>{b.meaning}</td>
                    <td>{b.next}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid-auto" style={{ ["--min" as string]: "320px", gap: 24 }}>
          <div className="card">
            <h2 style={{ fontSize: 22, marginBottom: 6 }}>Red-flag caps</h2>
            <p className="small muted" style={{ marginBottom: 16 }}>One fatal flaw can't be offset by strong answers elsewhere. If any applies, the score is capped.</p>
            <ul className="stack small" style={{ listStyle: "none", margin: 0, padding: 0, gap: 10 }}>
              {caps.map((c) => (
                <li key={c.reason} style={{ display: "flex", justifyContent: "space-between", gap: 16, paddingBottom: 10, borderBottom: "1px solid var(--track)" }}>
                  <span>{c.reason}</span>
                  <strong style={{ whiteSpace: "nowrap" }}>Cap {c.at}</strong>
                </li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h2 style={{ fontSize: 22, marginBottom: 6 }}>Top-band gates</h2>
            <p className="small muted" style={{ marginBottom: 16 }}>A score of 85+ counts as "Must build" only if all three hold. Otherwise it shows as 84.</p>
            <ul className="stack small" style={{ margin: 0, paddingLeft: 18, gap: 10 }}>
              <li>Every criterion scores at least {GATES.minCriterionScore}</li>
              <li>Validation &amp; traction scores at least {GATES.minValidationScore}</li>
              <li>Confidence is High ({GATES.minConfidencePct}% or more)</li>
            </ul>
          </div>
          <div className="card">
            <h2 style={{ fontSize: 22, marginBottom: 6 }}>Confidence score</h2>
            <p className="small muted" style={{ marginBottom: 16 }}>For each section you say what backs up your answers. Each evidence level has a weight; confidence is the average across all {totalQuestions} answers.</p>
            <div className="stack small" style={{ gap: 8 }}>
              {EVIDENCE_LEVELS.map((e, i) => (
                <div key={e.id} style={{ display: "grid", gridTemplateColumns: "14px 1fr 40px", gap: 10, alignItems: "center" }}>
                  <span className="swatch" style={{ width: 14, height: 14, background: EVIDENCE_COLORS[i] }} />
                  <span>{e.label}</span>
                  <strong className="num">{e.weight.toFixed(1)}</strong>
                </div>
              ))}
            </div>
            <p className="xs muted" style={{ marginTop: 14 }}>
              Low under {CONFIDENCE_LEVELS.medium}% · Medium {CONFIDENCE_LEVELS.medium}–{CONFIDENCE_LEVELS.high - 1}% · High {CONFIDENCE_LEVELS.high}% or more
            </p>
          </div>
        </section>

        <p><a href={href({ name: "sample" })} style={{ fontWeight: 600 }}>See a worked example: the ShiftSwap sample report</a></p>
      </main>
      <Footer />
    </>
  );
}
