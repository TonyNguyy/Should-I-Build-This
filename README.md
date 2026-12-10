# Should I Build This?

A small website that rates startup ideas. You answer 16 multiple-choice questions and get:

- a **score out of 100** and a **verdict**: *Build it*, *Promising: validate first*, *Risky: needs work* or *Rethink it*
- a **breakdown** across 7 categories
- your **strengths** and **risks**
- the **3 next steps** that matter most for your weakest areas

It's plain HTML, CSS and JavaScript, with no backend, no build step and no API keys. Answers stay in the
browser: past ratings are saved in `localStorage`, and share links keep everything in the URL.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
npm start
```

## Test

```bash
npm test
```

## How the scoring works

| Category       | Weight | What it asks |
|----------------|-------:|--------------|
| Problem        | 20% | How painful and frequent the problem is, and what people do today |
| Market         | 15% | How specific the customer is, how big the market is, why now |
| Solution       | 15% | How much better it is, and the evidence that people want it |
| Competition    | 10% | The competitive landscape and your moat |
| Business model | 15% | Who pays, and how you'll reach your first 100 customers |
| Founder fit    | 15% | How well you know the problem, and whether you can build it |
| Feasibility    | 10% | Time to a first version, and regulatory or technical risk |

Each answer is worth 0–4 points. A category's score is the share of points earned, and the total is
the weighted average of the categories. Some answers are **critical red flags** (a mild problem, a
solution that's "about the same" as what exists, or no one who'll pay). Any of them caps the total
at 64, so one fatal flaw can't hide behind good answers elsewhere.

## Project layout

```
index.html          page structure (landing, questionnaire, results)
css/styles.css      styles (light/dark mode, mobile, print)
js/questions.js     the rubric: questions, options, weights, verdicts (edit this to tune scoring)
js/scoring.js       pure scoring logic, shared by the browser and the tests
js/app.js           UI, history and share links
tests/              Node tests for the scoring
```

## Deploy

Because it's a static site, you can host it on GitHub Pages: go to **Settings → Pages**, choose
"Deploy from a branch", and pick the branch and `/ (root)` folder.
