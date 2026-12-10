/*
 * UI: the questionnaire, results page, history and share links.
 * All user-provided text is inserted with textContent, never innerHTML.
 */
(function () {
  "use strict";

  const { CATEGORIES } = window.SIBTQuestions;
  const Scoring = window.SIBTScoring;

  const HISTORY_KEY = "sibt:history:v1";
  const MAX_HISTORY = 10;
  const STEP_COUNT = CATEGORIES.length + 1; // idea step + one step per category
  const RING_CIRCUMFERENCE = 2 * Math.PI * 52;

  const $ = (sel) => document.querySelector(sel);

  /** Small DOM builder: el("p", { class: "x", text: "hi" }, child1, child2) */
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value === false || value == null) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children.flat()) {
      if (child != null) node.append(child);
    }
    return node;
  }

  // ---------- State ----------

  const state = {
    step: 0,
    idea: { name: "", pitch: "" },
    answers: {},
    editingId: null, // id of the history entry being edited, if any
    current: null, // record shown on the results page
  };

  function resetState() {
    state.step = 0;
    state.idea = { name: "", pitch: "" };
    state.answers = {};
    state.editingId = null;
  }

  const views = { intro: $("#intro"), wizard: $("#wizard"), results: $("#results") };

  function show(name) {
    for (const [key, view] of Object.entries(views)) view.hidden = key !== name;
    window.scrollTo(0, 0);
  }

  // ---------- Storage (fails silently in private mode / disabled storage) ----------

  function loadHistory() {
    try {
      const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(parsed) ? parsed.filter(isValidRecord) : [];
    } catch {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, MAX_HISTORY)));
    } catch {
      /* storage unavailable: history just won't persist */
    }
  }

  function isValidRecord(r) {
    return r && typeof r.id === "string" && typeof r.name === "string" &&
      Scoring.isComplete(Scoring.sanitizeAnswers(r.answers));
  }

  // ---------- Share links ----------
  // The hash holds the idea name, pitch and answer indexes. Nothing is sent to a server.

  function encodeShare(record) {
    const payload = { n: record.name, p: record.pitch, a: Scoring.answersToArray(record.answers) };
    return "#r=" + encodeURIComponent(JSON.stringify(payload));
  }

  function decodeShare(hash) {
    if (!hash.startsWith("#r=")) return null;
    try {
      const data = JSON.parse(decodeURIComponent(hash.slice(3)));
      const answers = Scoring.answersFromArray(data.a);
      if (typeof data.n !== "string" || !data.n.trim() || !Scoring.isComplete(answers)) return null;
      return {
        id: "shared",
        name: data.n.slice(0, 80),
        pitch: typeof data.p === "string" ? data.p.slice(0, 280) : "",
        answers,
      };
    } catch {
      return null;
    }
  }

  function setHash(hash) {
    history.replaceState(null, "", hash || location.pathname + location.search);
  }

  // ---------- Questionnaire ----------

  function startWizard(step) {
    state.step = step || 0;
    setHash("");
    show("wizard");
    renderStep();
  }

  function renderStep() {
    const body = $("#step-body");
    body.replaceChildren();
    $("#step-error").textContent = "";

    $("#progress-bar").style.width = `${((state.step + 1) / STEP_COUNT) * 100}%`;
    $("#progress-label").textContent = `Step ${state.step + 1} of ${STEP_COUNT}`;
    $("#back-btn").textContent = state.step === 0 ? "Cancel" : "Back";
    $("#next-btn").textContent = state.step === STEP_COUNT - 1 ? "See my rating" : "Next";

    if (state.step === 0) renderIdeaStep(body);
    else renderCategoryStep(body, CATEGORIES[state.step - 1]);

    // Move focus to the step heading so screen readers announce the new step.
    const heading = body.querySelector("h2");
    if (heading) heading.focus({ preventScroll: true });
  }

  function renderIdeaStep(body) {
    const nameInput = el("input", {
      id: "idea-name", type: "text", maxlength: "80", autocomplete: "off",
      placeholder: "e.g. ShiftSwap", required: true,
      oninput: (e) => { state.idea.name = e.target.value; },
    });
    nameInput.value = state.idea.name;

    const pitchInput = el("textarea", {
      id: "idea-pitch", rows: "3", maxlength: "280",
      placeholder: "e.g. An app that lets restaurant staff swap shifts without texting the manager.",
      oninput: (e) => { state.idea.pitch = e.target.value; },
    });
    pitchInput.value = state.idea.pitch;

    body.append(
      el("h2", { class: "step-title", tabindex: "-1", text: "What's your idea?" }),
      el("p", { class: "muted", text: "Give it a name, and describe it in one sentence if you like." }),
      el("label", { class: "field-label", for: "idea-name", text: "Idea name" }),
      nameInput,
      el("label", { class: "field-label", for: "idea-pitch" }, "One-line description ",
        el("span", { class: "muted", text: "(optional)" })),
      pitchInput
    );
  }

  function renderCategoryStep(body, cat) {
    body.append(
      el("p", { class: "eyebrow", text: `${cat.name} · ${cat.weight}% of score` }),
      el("h2", { class: "step-title", tabindex: "-1", text: cat.blurb })
    );

    for (const q of cat.questions) {
      const fieldset = el("fieldset", { class: "question", "data-question": q.id },
        el("legend", { text: q.text }));

      q.options.forEach((opt, i) => {
        const id = `${q.id}-${i}`;
        const input = el("input", {
          type: "radio", name: q.id, id, value: String(i),
          onchange: () => {
            state.answers[q.id] = i;
            fieldset.classList.remove("missing");
          },
        });
        input.checked = state.answers[q.id] === i;
        fieldset.append(el("label", { class: "option", for: id }, input, el("span", { text: opt.label })));
      });

      body.append(fieldset);
    }
  }

  /** Returns true if the current step is complete; otherwise shows what's missing. */
  function validateStep() {
    const error = $("#step-error");

    if (state.step === 0) {
      state.idea.name = state.idea.name.trim();
      if (!state.idea.name) {
        error.textContent = "Please give your idea a name.";
        $("#idea-name").focus();
        return false;
      }
      return true;
    }

    const missing = CATEGORIES[state.step - 1].questions.filter(
      (q) => !Number.isInteger(state.answers[q.id])
    );
    document.querySelectorAll(".question").forEach((fs) => {
      fs.classList.toggle("missing", missing.some((q) => q.id === fs.dataset.question));
    });
    if (missing.length) {
      error.textContent = missing.length === 1
        ? "Please answer the highlighted question."
        : `Please answer the ${missing.length} highlighted questions.`;
      const first = document.querySelector(`input[name="${missing[0].id}"]`);
      if (first) first.focus();
      return false;
    }
    return true;
  }

  function nextStep(event) {
    event.preventDefault();
    if (!validateStep()) return;
    if (state.step < STEP_COUNT - 1) {
      state.step += 1;
      renderStep();
      window.scrollTo(0, 0);
    } else {
      finish();
    }
  }

  function prevStep() {
    if (state.step === 0) {
      goHome();
      return;
    }
    state.step -= 1;
    renderStep();
    window.scrollTo(0, 0);
  }

  function finish() {
    const record = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: state.idea.name.trim(),
      pitch: state.idea.pitch.trim(),
      answers: Object.assign({}, state.answers),
      date: new Date().toISOString(),
    };
    const result = Scoring.evaluate(record.answers);
    record.total = result.total;
    record.verdictId = result.verdict.id;

    // When editing an existing rating, replace it instead of adding a duplicate.
    const history = loadHistory().filter((r) => r.id !== state.editingId);
    saveHistory([record, ...history]);
    state.editingId = null;

    showResults(record, { shared: false });
  }

  // ---------- Results ----------

  function showResults(record, { shared }) {
    const result = Scoring.evaluate(record.answers);
    state.current = record;

    setHash(encodeShare(record));
    show("results");

    $("#shared-notice").hidden = !shared;
    $("#edit-btn").textContent = shared ? "Start from these answers" : "Edit answers";
    $("#share-status").textContent = "";
    $("#result-name").textContent = record.name;
    $("#result-pitch").textContent = record.pitch;
    $("#result-pitch").hidden = !record.pitch;

    const verdictLabel = $("#verdict-label");
    verdictLabel.textContent = result.verdict.label;
    $("#results").dataset.verdict = result.verdict.id;
    $("#verdict-summary").textContent = result.verdict.summary;

    const capNote = $("#cap-note");
    capNote.hidden = !result.capped;
    capNote.textContent = result.capped
      ? `Without critical risks this would score ${result.uncappedTotal}. It's capped at ${result.total} because of a critical risk below: fix that first.`
      : "";

    animateScore(result.total);

    $("#breakdown").replaceChildren(...result.categories.map((c) =>
      el("li", { class: "breakdown-row" },
        el("span", { class: "breakdown-name", text: c.name }),
        el("span", {
          class: "bar", role: "meter", "aria-label": c.name,
          "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(c.score),
        }, el("span", { class: `bar-fill ${barClass(c.score)}`, style: `width:${c.score}%` })),
        el("span", { class: "breakdown-score", text: String(c.score) })
      )
    ));

    fillList($("#strengths"), result.strengths.map((s) => el("li", { text: s })),
      "No standout strengths yet. Your answers below show where to focus.");
    fillList($("#risks"), result.risks.map((r) =>
      el("li", { class: r.critical ? "critical" : "" },
        r.critical ? el("strong", { text: "Critical: " }) : null, r.text)),
      "No major risks flagged. Nice.");
    $("#next-steps").replaceChildren(...result.nextSteps.map((s) =>
      el("li", {}, el("strong", { text: s.category }), el("span", { text: s.text }))));
  }

  function fillList(list, items, emptyText) {
    list.replaceChildren(...(items.length ? items : [el("li", { class: "empty", text: emptyText })]));
  }

  function barClass(score) {
    if (score >= 75) return "good";
    if (score >= 50) return "ok";
    return "bad";
  }

  function animateScore(target) {
    const valueEl = $("#score-value");
    const ring = $("#ring-fill");
    ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - target / 100));
    $("#score-ring").setAttribute("aria-label", `Score: ${target} out of 100`);
    $("#score-ring").setAttribute("role", "img");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      valueEl.textContent = String(target);
      return;
    }
    const start = performance.now();
    const duration = 900;
    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      valueEl.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  async function copyShareLink() {
    const status = $("#share-status");
    try {
      await navigator.clipboard.writeText(location.href);
      status.textContent = "Link copied. Anyone with it can see this rating.";
    } catch {
      window.prompt("Copy this link:", location.href);
    }
  }

  function editAnswers() {
    const record = state.current;
    state.idea = { name: record.name, pitch: record.pitch };
    state.answers = Object.assign({}, record.answers);
    state.editingId = record.id === "shared" ? null : record.id;
    startWizard(1);
  }

  // ---------- Landing & history ----------

  function goHome() {
    resetState();
    setHash("");
    renderHistory();
    show("intro");
  }

  function renderHistory() {
    const history = loadHistory();
    $("#history").hidden = history.length === 0;
    $("#history-list").replaceChildren(...history.map((record) => {
      const result = Scoring.evaluate(record.answers);
      const date = record.date ? new Date(record.date).toLocaleDateString() : "";
      return el("li", {},
        el("button", {
          type: "button", class: "history-item",
          onclick: () => showResults(record, { shared: false }),
        },
          el("span", { class: `history-score ${barClass(result.total)}`, text: String(result.total) }),
          el("span", { class: "history-name", text: record.name }),
          el("span", { class: "muted small", text: `${result.verdict.label}${date ? " · " + date : ""}` })
        )
      );
    }));
  }

  // ---------- Wire up ----------

  $("#start-btn").addEventListener("click", () => { resetState(); startWizard(0); });
  $("#step-form").addEventListener("submit", nextStep);
  $("#back-btn").addEventListener("click", prevStep);
  $("#share-btn").addEventListener("click", copyShareLink);
  $("#edit-btn").addEventListener("click", editAnswers);
  $("#print-btn").addEventListener("click", () => window.print());
  $("#restart-btn").addEventListener("click", () => { resetState(); startWizard(0); });
  $("#shared-start-btn").addEventListener("click", () => { resetState(); startWizard(0); });
  $("#clear-history-btn").addEventListener("click", () => {
    if (window.confirm("Delete all your saved ratings from this browser?")) {
      saveHistory([]);
      renderHistory();
    }
  });
  $("#home-link").addEventListener("click", (e) => { e.preventDefault(); goHome(); });

  // Open a shared result if the URL has one; otherwise show the landing page.
  const shared = decodeShare(location.hash);
  if (shared) {
    showResults(shared, { shared: true });
  } else {
    goHome();
  }
})();
