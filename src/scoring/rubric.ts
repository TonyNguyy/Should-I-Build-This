/*
 * The evaluation rubric: 9 weighted criteria, 28 questions, evidence levels,
 * score bands, and the rules that keep the score honest. Edit this file to
 * tune the scoring; the engine and UI read everything from here.
 *
 * Weights are adapted from the Scorecard valuation method used by angel
 * investors (team 30%, opportunity 25%, product 15%, competition 10%,
 * channels 10%, other 5%), re-balanced for ideas that have not launched:
 * evidence of demand (Validation) is added and team is reduced.
 */
import type { Band, Criterion, EvidenceLevel } from "./types";

export const MAX_OPTION_SCORE = 4;

export const CRITERIA: Criterion[] = [
  {
    id: "problem",
    name: "Problem severity",
    shortName: "Problem",
    weight: 15,
    prompt: "Is this a real, painful problem that people already try to solve?",
    measures: "How painful, frequent and costly the problem is, and what people do about it today",
    weakLooksLike: "A mild nice-to-have nobody tries to solve",
    strongLooksLike: "Urgent, weekly or daily, with costly workarounds",
    basedOn: "Y Combinator (\"hair on fire\" problems); The Mom Test",
    strength: "A real, frequent problem that people already spend time or money on.",
    weakness: "The problem may not hurt enough for people to change what they do today.",
    experiment: {
      experiment: "Interview 15 people in your target group about how they handle the problem today. Don't pitch your idea.",
      pass: "10 of 15 rank it a top-3 problem",
      stop: "Fewer than 4 do",
    },
    questions: [
      {
        id: "pain",
        text: "How painful is the problem for the people who have it?",
        options: [
          { label: "A mild annoyance, more of a nice-to-have", score: 0,
            cap: { at: 54, reason: "The problem is a mild nice-to-have" } },
          { label: "Noticeable, but people live with it", score: 1 },
          { label: "A real frustration that costs time or money", score: 3 },
          { label: "Urgent: people actively look for a fix", score: 4 },
        ],
      },
      {
        id: "frequency",
        text: "How often do people run into it?",
        options: [
          { label: "Once a year or less", score: 0 },
          { label: "A few times a year", score: 1 },
          { label: "Monthly", score: 2 },
          { label: "Weekly", score: 3 },
          { label: "Daily", score: 4 },
        ],
      },
      {
        id: "workaround",
        text: "What do people do about it today?",
        options: [
          { label: "Nothing, they don't really try", score: 0,
            risk: { title: "People may not care enough to change", detail: "Nobody tries to solve this today.", likelihood: 2, impact: 3 } },
          { label: "Ignore it, or use a free tool that's \"good enough\"", score: 1 },
          { label: "Pay for an existing product they're unhappy with", score: 3,
            opportunity: "Win over customers who already pay for a product they dislike" },
          { label: "Hacky workarounds: spreadsheets, manual work, group chats", score: 4,
            opportunity: "Replace the spreadsheets and workarounds people use today" },
        ],
      },
    ],
  },
  {
    id: "market",
    name: "Market opportunity",
    shortName: "Market",
    weight: 15,
    prompt: "Who exactly is the customer, how many are there, and why now?",
    measures: "A specific first customer, market size (TAM, SAM, SOM) and why now",
    weakLooksLike: "\"Everyone\", size unknown, no timing reason",
    strongLooksLike: "Named buyers, a large reachable segment, a clear shift making it possible now",
    basedOn: "Scorecard method (size of opportunity); Sequoia (\"why now\")",
    strength: "A clear first customer in a market worth pursuing.",
    weakness: "The first customer or the size of the market is unclear.",
    experiment: {
      experiment: "Size your segment bottom-up from a real source (industry census, directories) and list 50 named target customers.",
      pass: "Segment worth $50M+ a year and 50 names found",
      stop: "Under 1,000 reachable customers",
    },
    questions: [
      {
        id: "customer",
        text: "How clearly can you name your first customer?",
        options: [
          { label: "Everyone could use it", score: 0,
            risk: { title: "No specific first customer", detail: "\"Everyone\" isn't a customer you can reach.", likelihood: 3, impact: 2 } },
          { label: "A broad group (e.g. \"small businesses\")", score: 1 },
          { label: "A specific segment (e.g. \"independent restaurants with 15+ staff\")", score: 3 },
          { label: "I can name real people or companies who'd buy it", score: 4 },
        ],
      },
      {
        id: "size",
        text: "Roughly how many potential customers are there?",
        options: [
          { label: "I'm not sure", score: 0,
            risk: { title: "Market size unknown", detail: "You haven't estimated how many customers exist.", likelihood: 2, impact: 2 } },
          { label: "Hundreds", score: 1 },
          { label: "Thousands", score: 2 },
          { label: "Hundreds of thousands", score: 3 },
          { label: "Millions", score: 4 },
        ],
      },
      {
        id: "timing",
        text: "Why is now the right time for this?",
        options: [
          { label: "It's been tried and failed, and I'm not sure what's changed", score: 0,
            risk: { title: "Others have failed here before", detail: "It's unclear what's different this time.", likelihood: 2, impact: 3 } },
          { label: "No particular reason", score: 1 },
          { label: "A trend is making the problem bigger", score: 3 },
          { label: "New technology, regulation or behavior makes it newly possible", score: 4,
            opportunity: "Ride the shift that makes this newly possible" },
        ],
      },
      {
        id: "growth",
        text: "How is spending on this problem changing?",
        options: [
          { label: "Shrinking", score: 0 },
          { label: "Flat, or I'm not sure", score: 1 },
          { label: "Growing", score: 3 },
          { label: "Growing fast (20%+ a year)", score: 4,
            opportunity: "A fast-growing market lifts every player in it" },
        ],
      },
    ],
  },
  {
    id: "validation",
    name: "Validation & traction",
    shortName: "Validation",
    weight: 15,
    prompt: "What evidence do you have that people want this?",
    measures: "Evidence of demand: interviews, sign-ups, pre-orders, retention, revenue",
    weakLooksLike: "Founder's conviction only",
    strongLooksLike: "Retained users or recurring revenue",
    basedOn: "Lean Startup; Sean Ellis product–market fit test",
    strength: "Real evidence that people want this, beyond your own opinion.",
    weakness: "Little evidence yet that people will use or pay for this.",
    experiment: {
      experiment: "Run a free concierge pilot with 3 target customers, doing the core job by hand.",
      pass: "2 of 3 use it every week for 4 weeks",
      stop: "No weekly use after 2 weeks",
    },
    questions: [
      {
        id: "interviews",
        text: "How many people in your target group have you spoken to about the problem?",
        options: [
          { label: "None yet", score: 0 },
          { label: "1–4 people", score: 1 },
          { label: "5–14 people", score: 3 },
          { label: "15 or more", score: 4 },
        ],
      },
      {
        id: "signal",
        text: "What's the strongest signal of demand you have?",
        options: [
          { label: "Just my own conviction", hint: "No outside signal yet", score: 0,
            risk: { title: "Demand is unproven", detail: "No outside signal that people want this.", likelihood: 3, impact: 3 } },
          { label: "Positive feedback in conversations", hint: "People said they'd use it", score: 1 },
          { label: "Waitlist sign-ups or a letter of intent", hint: "People gave an email, time or a written commitment", score: 2,
            opportunity: "Convert your waitlist into paying pilot customers" },
          { label: "Pre-orders, deposits or pilot fees", hint: "People paid before it exists", score: 3 },
          { label: "Active, retained users or recurring revenue", hint: "People keep using or paying for a working version", score: 4 },
        ],
      },
      {
        id: "topthree",
        text: "When you describe the problem, how many people say it's a top-3 problem for them?",
        options: [
          { label: "I haven't asked", score: 0 },
          { label: "A few", score: 1 },
          { label: "About half", score: 3 },
          { label: "Most of them", score: 4 },
        ],
      },
      {
        id: "pay",
        text: "Has anyone offered to pay, or asked when they can buy?",
        options: [
          { label: "No", score: 0 },
          { label: "Some asked when it will be available", score: 2 },
          { label: "Some offered to pay", score: 3 },
          { label: "Some already paid", score: 4 },
        ],
      },
    ],
  },
  {
    id: "founder",
    name: "Founder & team fit",
    shortName: "Founder fit",
    weight: 15,
    prompt: "Are you the right person to build this?",
    measures: "Insight into the problem, ability to build, commitment, gaps in the team",
    weakLooksLike: "Outsider with no way to build it",
    strongLooksLike: "Lived the problem, can ship the first version, full-time",
    basedOn: "Scorecard method (strength of team, its largest weight); YC founder questions",
    strength: "You're well placed to build this: you know the space and can ship.",
    weakness: "Gaps in insight, skills or time could slow you down.",
    experiment: {
      experiment: "Spend a week where your customers work, and find a co-founder or freelancer to cover your biggest skill gap.",
      pass: "Gap covered and 3 new insights",
      stop: "No one to build it within a month",
    },
    questions: [
      {
        id: "insight",
        text: "How well do you know this problem?",
        options: [
          { label: "Not much, I just think it's a good idea", score: 0,
            risk: { title: "Outsider to the problem", detail: "Your assumptions about customers are untested.", likelihood: 2, impact: 2 } },
          { label: "I've researched it", score: 1 },
          { label: "I've seen it up close (a friend's or client's problem)", score: 2 },
          { label: "I've lived it, or worked in this industry for years", score: 4 },
        ],
      },
      {
        id: "build",
        text: "Can you (or your team) build the first version?",
        options: [
          { label: "No, and I have no plan or budget to get it built", score: 0,
            cap: { at: 69, reason: "No way to build or fund a first version" } },
          { label: "No, I'd need to hire someone or find a co-founder", score: 1 },
          { label: "Partly: I could make a rough no-code version", score: 2 },
          { label: "Yes, we have the skills to build it", score: 4 },
        ],
      },
      {
        id: "commitment",
        text: "How much time are you putting in?",
        options: [
          { label: "It's a side idea for someday", score: 0,
            risk: { title: "Limited time to execute", detail: "Part-time effort slows learning.", likelihood: 2, impact: 2 } },
          { label: "Nights and weekends", score: 2 },
          { label: "I'll go full-time once it's validated", score: 3 },
          { label: "Full-time now", score: 4 },
        ],
      },
      {
        id: "coverage",
        text: "Does your team cover building, selling, and knowing the industry?",
        options: [
          { label: "None of the three yet", score: 0 },
          { label: "One of the three", score: 1 },
          { label: "Two of the three", score: 3 },
          { label: "All three", score: 4 },
        ],
      },
    ],
  },
  {
    id: "solution",
    name: "Solution & differentiation",
    shortName: "Solution",
    weight: 10,
    prompt: "Is your solution clearly better than what people use today?",
    measures: "How much better it is than current alternatives, on what matters most to buyers",
    weakLooksLike: "About the same as what exists",
    strongLooksLike: "10× better on a key job",
    basedOn: "Scorecard method (product/technology); Peter Thiel's 10× rule",
    strength: "Clearly better than today's alternatives on what matters.",
    weakness: "Not different enough to make people switch.",
    experiment: {
      experiment: "Show a clickable mockup side by side with what customers use now, and ask which they'd pick and why.",
      pass: "7 of 10 pick yours",
      stop: "Fewer than 4 do",
    },
    questions: [
      {
        id: "better",
        text: "Compared to what people use today, your solution is…",
        options: [
          { label: "About the same, just mine", score: 0,
            cap: { at: 69, reason: "Solution is \"about the same\" as alternatives" } },
          { label: "A bit better or a bit cheaper", score: 1 },
          { label: "Clearly better at one thing that matters", score: 3 },
          { label: "10× better, in a different league", score: 4 },
        ],
      },
      {
        id: "switching",
        text: "How easy is it for customers to start using it?",
        options: [
          { label: "Hard: data migration, retraining or long contracts", score: 0,
            risk: { title: "Switching is hard for customers", detail: "Migration or contracts slow adoption.", likelihood: 2, impact: 2 } },
          { label: "Some effort", score: 2 },
          { label: "Easy: it works alongside what they already use", score: 4 },
        ],
      },
      {
        id: "timetovalue",
        text: "How quickly does a new user get value?",
        options: [
          { label: "After weeks of setup", score: 0 },
          { label: "Within a few days", score: 2 },
          { label: "Within the first session", score: 4 },
        ],
      },
    ],
  },
  {
    id: "business",
    name: "Business model",
    shortName: "Business model",
    weight: 10,
    prompt: "Who pays, how much, and do the numbers work?",
    measures: "Who pays, willingness to pay, gross margin, LTV : CAC and payback period",
    weakLooksLike: "Unclear who pays",
    strongLooksLike: "Buyer with budget, LTV : CAC ≥ 3 : 1, payback ≤ 12 months",
    basedOn: "Unit-economics benchmarks common in SaaS investing",
    strength: "A clear buyer, and the unit economics look healthy.",
    weakness: "It's unclear who will pay, how much, or whether the numbers work.",
    experiment: {
      experiment: "Ask 15 target buyers to commit to a paid pilot at your planned price.",
      pass: "5 of 15 agree to pay",
      stop: "Fewer than 2 agree",
    },
    questions: [
      {
        id: "payer",
        text: "Who pays, and how willing are they?",
        options: [
          { label: "It's unclear who would pay", score: 0,
            cap: { at: 54, reason: "No one identified who would pay" } },
          { label: "Users, but they expect it free (ads, or \"figure it out later\")", score: 1 },
          { label: "Consumers would pay a small amount", score: 2 },
          { label: "Businesses would pay because it saves or makes them money", score: 4 },
        ],
      },
      {
        id: "pricing",
        text: "How did you set your price?",
        options: [
          { label: "I haven't set one", score: 0,
            risk: { title: "Customers may not pay your price", detail: "No price has been set or tested.", likelihood: 2, impact: 3 } },
          { label: "I guessed", score: 1,
            risk: { title: "Customers may not pay your price", detail: "Pricing is an untested guess.", likelihood: 2, impact: 3 } },
          { label: "I compared competitors' prices", score: 2 },
          { label: "Customers named or accepted a price", score: 4 },
        ],
      },
      {
        id: "margin",
        text: "What gross margin do you expect?",
        options: [
          { label: "Under 30%", score: 0 },
          { label: "30–60%", score: 1 },
          { label: "60–80%", score: 3 },
          { label: "Over 80%", score: 4 },
        ],
      },
    ],
  },
  {
    id: "gtm",
    name: "Go-to-market",
    shortName: "Go-to-market",
    weight: 10,
    prompt: "How will you reach your first 100 customers?",
    measures: "A believable channel to the first 100 customers and its expected cost",
    weakLooksLike: "\"It'll go viral\"",
    strongLooksLike: "Existing audience, network or distribution partner",
    basedOn: "Scorecard method (sales channels); Traction's Bullseye framework",
    strength: "A believable, tested path to your first customers.",
    weakness: "No proven way to reach customers at a sensible cost.",
    experiment: {
      experiment: "Test two channels with a small budget and measure the cost per sign-up.",
      pass: "Cost per customer within your CAC target over 20 sign-ups",
      stop: "Cost is double your target",
    },
    questions: [
      {
        id: "channel",
        text: "How will you reach your first 100 customers?",
        options: [
          { label: "Not sure yet, or \"it'll go viral\"", score: 0,
            risk: { title: "No plan to reach customers", detail: "Great products die without distribution.", likelihood: 3, impact: 2 } },
          { label: "Paid ads", score: 1 },
          { label: "Content, SEO or a community I'd build", score: 2 },
          { label: "I already have access: an audience, a network or a partner", score: 4,
            opportunity: "Launch through the audience or network you already have" },
        ],
      },
      {
        id: "cycle",
        text: "How long from first contact to purchase?",
        options: [
          { label: "Months, with procurement or approvals", score: 0 },
          { label: "A few weeks", score: 2 },
          { label: "A few days", score: 3 },
          { label: "Instant: they sign up and pay themselves", score: 4 },
        ],
      },
      {
        id: "tested",
        text: "Have you tested a channel yet?",
        options: [
          { label: "No", score: 0,
            risk: { title: "Acquisition cost is unknown", detail: "No channel has been tested yet.", likelihood: 2, impact: 2 } },
          { label: "A small experiment", score: 2 },
          { label: "Yes, one brings in sign-ups consistently", score: 4 },
        ],
      },
    ],
  },
  {
    id: "competition",
    name: "Competition & moat",
    shortName: "Competition",
    weight: 5,
    prompt: "Who else is solving this, and what stops them from copying you?",
    measures: "Competitive gaps and what stops copying over time",
    weakLooksLike: "Dominant incumbent, nothing defensible",
    strongLooksLike: "Clear gap plus network effects, data or switching costs",
    basedOn: "Scorecard method (competitive environment); Hamilton Helmer's 7 Powers",
    strength: "A clear gap in the market and a way to defend it.",
    weakness: "Competitors could out-muscle or copy you.",
    experiment: {
      experiment: "List 5 competitors and substitutes, and read their 1–3 star reviews to find the gap you'll own.",
      pass: "A gap at least 3 competitors share",
      stop: "Every complaint is already being fixed",
    },
    questions: [
      {
        id: "landscape",
        text: "What does the competition look like?",
        options: [
          { label: "A dominant company already owns this space", score: 0,
            risk: { title: "A dominant player owns this space", detail: "You need an angle they can't follow.", likelihood: 3, impact: 3 } },
          { label: "No competitors that I know of", score: 1,
            risk: { title: "No competition may mean no market", detail: "Look for substitutes and failed attempts.", likelihood: 2, impact: 2 } },
          { label: "A crowded market of similar products", score: 1 },
          { label: "A few competitors, with clear gaps", score: 4,
            opportunity: "Target the gaps competitors leave open" },
        ],
      },
      {
        id: "moat",
        text: "What would stop a competitor from copying you?",
        options: [
          { label: "Nothing, really", score: 0,
            risk: { title: "Competitors can copy you", detail: "Nothing defends your position yet.", likelihood: 3, impact: 3 } },
          { label: "Being first, or my brand", score: 1,
            risk: { title: "Competitors can copy you", detail: "Being first rarely protects for long.", likelihood: 2, impact: 3 } },
          { label: "Unique know-how, data or relationships", score: 3 },
          { label: "Network effects, patents or high switching costs", score: 4 },
        ],
      },
    ],
  },
  {
    id: "feasibility",
    name: "Feasibility & risk",
    shortName: "Feasibility",
    weight: 5,
    prompt: "How hard is it to get a first version in front of users?",
    measures: "Time and cost to a first version; legal, regulatory and technical risk",
    weakLooksLike: "Over a year, or needs approvals or unsolved technology",
    strongLooksLike: "Under a month, few blockers",
    basedOn: "Scorecard method (other factors); Berkus method (technology and execution risk)",
    strength: "You can get a first version out quickly, with few blockers.",
    weakness: "Building the first version is slow, risky or regulated.",
    experiment: {
      experiment: "Cut scope to what you could ship in 4 weeks, and get one expert opinion on legal or technical risk.",
      pass: "A 4-week plan and no blockers found",
      stop: "A blocker with no workaround",
    },
    questions: [
      {
        id: "mvp",
        text: "How long until people can try a first version?",
        options: [
          { label: "More than a year", score: 0,
            risk: { title: "Slow path to a first version", detail: "Over a year without user feedback.", likelihood: 2, impact: 2 } },
          { label: "3–12 months", score: 1 },
          { label: "1–3 months", score: 3 },
          { label: "Less than a month", score: 4 },
        ],
      },
      {
        id: "regulatory",
        text: "Are there legal, regulatory or technical risks?",
        options: [
          { label: "Major: needs licenses, approvals or unsolved technology", score: 0,
            cap: { at: 54, reason: "An unresolved legal, regulatory or technical blocker" } },
          { label: "Some, manageable with expert help", score: 2,
            risk: { title: "Legal or regulatory hurdles", detail: "Some rules apply; get expert advice early.", likelihood: 1, impact: 3 } },
          { label: "Minimal", score: 4 },
        ],
      },
    ],
  },
];

export const EVIDENCE_LEVELS: EvidenceLevel[] = [
  { id: "assumption", label: "Assumption", weight: 0.2 },
  { id: "desk", label: "Desk research", weight: 0.4 },
  { id: "interviews", label: "Customer interviews", weight: 0.6 },
  { id: "data", label: "Usage or sign-up data", weight: 0.8 },
  { id: "revenue", label: "Revenue", weight: 1.0 },
];

/** Ordered from highest to lowest. */
export const BANDS: Band[] = [
  { id: "must", min: 85, max: 100, label: "Must build",
    meaning: "Strong on every criterion, backed by real evidence. Few ideas reach this before launch.",
    next: "Build the smallest version that delivers the core value and get it to paying users within 4–6 weeks." },
  { id: "sprint", min: 70, max: 84, label: "Build with a validation sprint",
    meaning: "A solid idea with one or two unproven assumptions.",
    next: "Run 2–4 weeks of focused tests on the weakest criteria, then build if they pass." },
  { id: "unproven", min: 55, max: 69, label: "Promising, but unproven",
    meaning: "There's a real opportunity, but too much rests on assumptions.",
    next: "Don't write code yet. Validate the problem and willingness to pay with interviews and a landing page." },
  { id: "rework", min: 40, max: 54, label: "Needs major rework",
    meaning: "Several core pieces are missing or weak: the customer, the problem or the model.",
    next: "Revisit who it's for and what problem it solves. Consider a pivot on the weakest criterion." },
  { id: "dont", min: 0, max: 39, label: "Don't build as is",
    meaning: "The fundamentals aren't there yet.",
    next: "Return to customer discovery and start from a problem people already pay to solve." },
];

/** "Must build" needs all of these; otherwise an 85+ score shows as 84. */
export const GATES = {
  minCriterionScore: 60,
  minValidationScore: 75,
  minConfidencePct: 70,
} as const;

export const STATUS_THRESHOLDS = { strong: 75, ok: 60 } as const;

export const CONFIDENCE_LEVELS = { high: 70, medium: 40 } as const;

/** Midpoint gross margin implied by each answer to the "margin" question. */
export const MARGIN_FROM_ANSWER = [0.2, 0.45, 0.7, 0.85] as const;

export const ALL_QUESTIONS = CRITERIA.flatMap((c) =>
  c.questions.map((q) => ({ ...q, criterionId: c.id }))
);

/** One-line reason shown under "Why we ask" for each question. */
export const WHY_WE_ASK: Record<string, string> = {
  pain: "People only change how they work for problems that hurt. Mild annoyances rarely turn into sales.",
  frequency: "A problem people hit every day or week builds habit and keeps them coming back.",
  workaround: "If people already spend time or money on a workaround, the demand is proven and you know what to beat.",
  customer: "Ideas aimed at \"everyone\" usually reach no one. A specific first customer makes every other decision easier.",
  size: "The market has to be big enough to support a business once you win your share of it.",
  timing: "A recent change in technology, rules or behaviour is often what lets a new company win now.",
  growth: "Growing spending lifts every company in the space. Shrinking budgets mean fighting for scraps.",
  interviews: "Five or more conversations is the usual minimum to spot a pattern rather than one opinion (Lean Startup customer discovery).",
  signal: "Actions beat compliments. An email, a deposit or a payment is much stronger proof than someone saying they would use it.",
  topthree: "If it isn't one of someone's top three problems, they rarely change how they work to fix it.",
  pay: "Unprompted questions about price or launch dates are the earliest sign that people will pay.",
  insight: "Founders who lived the problem spot details and shortcuts that outsiders miss.",
  build: "Being able to build the first version yourself makes testing faster and cheaper.",
  commitment: "Investors and customers back founders who are fully in. Part-time projects move slowly.",
  coverage: "Early teams need someone who can build, someone who can sell, and someone who knows the industry.",
  better: "People switch for something clearly better, often ten times better, not slightly better.",
  switching: "Every step between interest and use loses customers. Easy starts mean faster growth.",
  timetovalue: "Users who see value in minutes stay. Ones who wait weeks often give up first.",
  payer: "A clear payer with a budget is the difference between a product and a hobby.",
  pricing: "Prices tested with real buyers are far more reliable than guesses or copying competitors.",
  margin: "Healthy gross margins leave money to spend on growth and support.",
  channel: "A specific way to reach your first 100 customers matters more than a big plan for a million.",
  cycle: "Long sales cycles burn cash and slow learning, especially before you have funding.",
  tested: "A channel that has already brought in sign-ups or sales takes a big guess out of the plan.",
  landscape: "A crowded market isn't fatal, but you need a clear gap the big players ignore.",
  moat: "If a competitor can copy you in a month, early success just invites them in.",
  mvp: "The sooner people can try a version, the sooner you learn whether the idea works.",
  regulatory: "Legal or technical blockers can stop an idea no matter how good the demand is.",
};
