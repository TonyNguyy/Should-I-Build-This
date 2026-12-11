# Should I Build It?

A website that rates startup ideas. Founders answer 28 questions and get a score out of 100, a verdict,
and a full analysis report.

Built with **Vite + React + TypeScript**. There's no backend: reports are saved in the browser, and share
links carry the whole report in the URL.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm test           # scoring engine tests
npm run build      # type-check and build to dist/
```

## How scoring works

9 criteria, weighted from investor frameworks (mainly the angel-investor **Scorecard method**, plus YC,
Sequoia, The Mom Test, the Sean Ellis PMF test and 7 Powers), re-balanced for pre-launch ideas:

| Criterion | Weight | Criterion | Weight |
|---|---:|---|---:|
| Problem severity | 15% | Business model | 10% |
| Market opportunity | 15% | Go-to-market | 10% |
| Validation & traction | 15% | Competition & moat | 5% |
| Founder & team fit | 15% | Feasibility & risk | 5% |
| Solution & differentiation | 10% | | |

1. Each answer is worth 0–4 points. A criterion's score is its points scaled to 0–100.
2. The overall score is the weighted sum of the 9 criteria.
3. **Red flags cap the score** (e.g. nobody would pay → max 54).
4. **"Must build" (85+) needs gates**: every criterion ≥ 60, Validation ≥ 75, confidence ≥ 70%. Otherwise it shows 84.
5. A separate **confidence score** weights each section by its evidence: assumption 0.2, desk research 0.4,
   interviews 0.6, usage data 0.8, revenue 1.0.

There is no AI in the loop: scoring is a fixed formula that runs in the browser. Only the multiple-choice
answers are scored. The idea's name and pitch just label the report, and the optional numbers (customers,
price, margin, churn, CAC) feed the market and unit-economics sections, not the score.

While answering, a **live estimate** scores the questions answered so far (weights re-balanced over the
sections started, red-flag caps applied). Every question has a "Why we ask" note, and A–E keys answer it.

| Score | Verdict |
|---|---|
| 85–100 | Must build |
| 70–84 | Build with a validation sprint |
| 55–69 | Promising, but unproven |
| 40–54 | Needs major rework |
| 0–39 | Don't build as is |

The report adds a score breakdown, scorecard table, points-missed chart, evidence breakdown, risk map,
market size (TAM/SAM/SOM), unit economics (LTV, CAC, LTV : CAC, payback), SWOT, a 30/60/90-day
validation plan and a path to 85.

## Project layout

```
src/scoring/rubric.ts    criteria, questions, weights, bands, gates: edit this to tune scoring
src/scoring/engine.ts    pure scoring logic: Submission in, Report out
src/scoring/sample.ts    the ShiftSwap sample idea
src/lib/                 share links, local storage, hash routing, formatting
src/components/          landing, questionnaire, methodology, report
```

## Deploy

`.github/workflows/deploy.yml` tests, builds and deploys to GitHub Pages on every push to `main`.
One-time setup: **Settings → Pages → Source: GitHub Actions**.
