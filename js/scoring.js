/*
 * Pure scoring logic: turns answers into a rating. No DOM access here, so the
 * same file runs in the browser and in the Node test suite.
 *
 * `answers` is an object mapping question id -> chosen option index,
 * e.g. { pain: 3, frequency: 4, ... }.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./questions.js"));
  } else {
    root.SIBTScoring = factory(root.SIBTQuestions);
  }
})(typeof self !== "undefined" ? self : this, function (Q) {
  "use strict";

  const { CATEGORIES, VERDICTS, MAX_OPTION_SCORE, CRITICAL_CAP } = Q;

  /** All questions in display order, each tagged with its category id. */
  const QUESTIONS = CATEGORIES.flatMap((cat) =>
    cat.questions.map((q) => Object.assign({ categoryId: cat.id }, q))
  );

  function optionFor(question, answers) {
    const idx = answers[question.id];
    return Number.isInteger(idx) ? question.options[idx] : undefined;
  }

  /** Keep only known question ids with in-range option indexes. */
  function sanitizeAnswers(raw) {
    const clean = {};
    if (!raw || typeof raw !== "object") return clean;
    for (const q of QUESTIONS) {
      const idx = raw[q.id];
      if (Number.isInteger(idx) && idx >= 0 && idx < q.options.length) {
        clean[q.id] = idx;
      }
    }
    return clean;
  }

  function isComplete(answers) {
    return QUESTIONS.every((q) => optionFor(q, answers) !== undefined);
  }

  function verdictFor(total) {
    return VERDICTS.find((v) => total >= v.min) || VERDICTS[VERDICTS.length - 1];
  }

  /** Answers as a compact array of option indexes in question order (-1 = unanswered). */
  function answersToArray(answers) {
    return QUESTIONS.map((q) => (Number.isInteger(answers[q.id]) ? answers[q.id] : -1));
  }

  function answersFromArray(arr) {
    const raw = {};
    if (Array.isArray(arr)) {
      QUESTIONS.forEach((q, i) => {
        raw[q.id] = arr[i];
      });
    }
    return sanitizeAnswers(raw);
  }

  function evaluate(rawAnswers) {
    const answers = sanitizeAnswers(rawAnswers);
    const flags = [];

    const categories = CATEGORIES.map((cat) => {
      let sum = 0;
      let answered = 0;
      for (const q of cat.questions) {
        const opt = optionFor(q, answers);
        if (!opt) continue;
        answered += 1;
        sum += opt.score;
        if (opt.flag) {
          flags.push({ text: opt.flag, critical: Boolean(opt.critical), categoryId: cat.id });
        }
      }
      const score = answered ? Math.round((sum / (answered * MAX_OPTION_SCORE)) * 100) : 0;
      return {
        id: cat.id,
        name: cat.name,
        weight: cat.weight,
        score,
        strength: cat.strength,
        weakness: cat.weakness,
        tip: cat.tip,
      };
    });

    const totalWeight = categories.reduce((s, c) => s + c.weight, 0);
    const uncappedTotal = Math.round(
      categories.reduce((s, c) => s + c.score * c.weight, 0) / totalWeight
    );

    const hasCritical = flags.some((f) => f.critical);
    const capped = hasCritical && uncappedTotal > CRITICAL_CAP;
    const total = capped ? CRITICAL_CAP : uncappedTotal;

    const strengths = categories
      .filter((c) => c.score >= 75)
      .sort((a, b) => b.score - a.score)
      .map((c) => c.strength);

    // Critical risks first, then answer-specific flags, then weak categories
    // that didn't already produce a specific flag.
    const flaggedCategories = new Set(flags.map((f) => f.categoryId));
    const risks = [
      ...flags.filter((f) => f.critical).map((f) => ({ text: f.text, critical: true })),
      ...flags.filter((f) => !f.critical).map((f) => ({ text: f.text, critical: false })),
      ...categories
        .filter((c) => c.score < 50 && !flaggedCategories.has(c.id))
        .map((c) => ({ text: c.weakness, critical: false })),
    ];

    const weakest = categories
      .filter((c) => c.score < 75)
      .sort((a, b) => a.score - b.score || b.weight - a.weight)
      .slice(0, 3);
    const nextSteps = weakest.length
      ? weakest.map((c) => ({ category: c.name, text: c.tip }))
      : [{
          category: "Ship it",
          text: "Your fundamentals look strong. Build the smallest useful version and get it to 10 real users within a month.",
        }];

    return {
      total,
      uncappedTotal,
      capped,
      complete: isComplete(answers),
      verdict: verdictFor(total),
      categories,
      strengths,
      risks,
      nextSteps,
    };
  }

  return {
    QUESTIONS,
    evaluate,
    sanitizeAnswers,
    isComplete,
    verdictFor,
    answersToArray,
    answersFromArray,
  };
});
