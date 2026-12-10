/*
 * The evaluation rubric: categories, their weights, the questions in each,
 * and the verdict bands. Everything the app asks and scores lives here, so
 * tuning the rubric never requires touching the UI or the scoring code.
 *
 * Each option has a score from 0 (worst) to 4 (best). An option may carry a
 * `flag` (shown as a risk on the results page); a `critical` flag caps the
 * overall score at CRITICAL_CAP, because one fatal flaw sinks an idea no
 * matter how good the rest looks.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SIBTQuestions = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MAX_OPTION_SCORE = 4;
  const CRITICAL_CAP = 64;

  const CATEGORIES = [
    {
      id: "problem",
      name: "Problem",
      weight: 20,
      blurb: "Is this a real, painful problem that people already try to solve?",
      strength: "You're solving a real pain that people run into often.",
      weakness: "The problem may not hurt enough for people to change what they do today.",
      tip: "Interview 10–15 people who have the problem. Ask how they handle it today and what it costs them. Don't pitch your solution.",
      questions: [
        {
          id: "pain",
          text: "How painful is the problem for the people who have it?",
          options: [
            { label: "A mild annoyance, more of a nice-to-have", score: 0, critical: true,
              flag: "The problem is mild. People rarely pay for, or switch to, a nice-to-have." },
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
              flag: "Nobody tries to solve this today. That's often a sign the problem isn't real." },
            { label: "Ignore it, or use a free tool that's \"good enough\"", score: 1 },
            { label: "Pay for an existing product they're unhappy with", score: 3 },
            { label: "Hacky workarounds: spreadsheets, manual work, duct tape", score: 4 },
          ],
        },
      ],
    },
    {
      id: "market",
      name: "Market",
      weight: 15,
      blurb: "Who exactly is the customer, how many are there, and why now?",
      strength: "You have a clear target customer in a market worth pursuing.",
      weakness: "The target customer or the size of the market is unclear.",
      tip: "Write down your first customer in one sentence (who, where, what job). Then estimate how many exist from real data, not a top-down percentage.",
      questions: [
        {
          id: "customer",
          text: "How clearly can you name your first customer?",
          options: [
            { label: "Everyone could use it", score: 0,
              flag: "\"Everyone\" isn't a customer. Pick one specific group to win first." },
            { label: "A broad group (e.g. \"small businesses\")", score: 1 },
            { label: "A specific segment (e.g. \"independent dental clinics in the US\")", score: 3 },
            { label: "I can name real people or companies who'd buy it", score: 4 },
          ],
        },
        {
          id: "size",
          text: "Roughly how many potential customers are there?",
          options: [
            { label: "I'm not sure", score: 0,
              flag: "You haven't estimated the market size yet." },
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
            { label: "It's been tried and failed before, and I'm not sure what's changed", score: 0,
              flag: "Others have failed here. Know exactly why before you try again." },
            { label: "No particular reason", score: 1 },
            { label: "A trend is making the problem bigger", score: 3 },
            { label: "New technology, regulation or behavior makes it newly possible", score: 4 },
          ],
        },
      ],
    },
    {
      id: "solution",
      name: "Solution",
      weight: 15,
      blurb: "Is your solution clearly better, and is there evidence people want it?",
      strength: "Your solution stands out, and you have evidence people want it.",
      weakness: "There's little evidence yet that people want this solution over what they use now.",
      tip: "Put up a landing page or a clickable mockup and ask for a sign-up or a pre-order. Real commitments beat compliments.",
      questions: [
        {
          id: "better",
          text: "Compared to what people use today, your solution is…",
          options: [
            { label: "About the same, just mine", score: 0, critical: true,
              flag: "Being \"about the same\" rarely gets anyone to switch." },
            { label: "A bit better or a bit cheaper", score: 1 },
            { label: "Clearly better at one thing that matters", score: 3 },
            { label: "10× better, in a different league", score: 4 },
          ],
        },
        {
          id: "validation",
          text: "What evidence do you have that people want it?",
          options: [
            { label: "None yet, just my own hunch", score: 0,
              flag: "No outside validation yet. Everything rests on assumptions." },
            { label: "Friends and family say it's a good idea", score: 1 },
            { label: "Strangers in my target group confirmed the problem", score: 2 },
            { label: "People joined a waitlist or pre-ordered", score: 3 },
            { label: "People already use or pay for a prototype", score: 4 },
          ],
        },
      ],
    },
    {
      id: "competition",
      name: "Competition",
      weight: 10,
      blurb: "Who else is solving this, and what stops them from copying you?",
      strength: "You've found a gap in the market and have a way to defend it.",
      weakness: "Competitors could out-muscle or copy you easily.",
      tip: "List 5 competitors and substitutes (including spreadsheets and doing nothing). Read their 1–3 star reviews: that's your opening.",
      questions: [
        {
          id: "landscape",
          text: "What does the competition look like?",
          options: [
            { label: "A dominant company already owns this space", score: 0,
              flag: "A dominant player owns this space. You need a sharp angle they can't follow." },
            { label: "No competitors at all that I know of", score: 1,
              flag: "No competition can mean no market. Look for substitutes and failed attempts." },
            { label: "A crowded market of similar products", score: 1 },
            { label: "A few competitors, with clear gaps", score: 4 },
          ],
        },
        {
          id: "moat",
          text: "What would stop a competitor from copying you?",
          options: [
            { label: "Nothing, really", score: 0 },
            { label: "Being first, or my brand", score: 1 },
            { label: "Unique know-how, data or relationships", score: 3 },
            { label: "Network effects, patents or high switching costs", score: 4 },
          ],
        },
      ],
    },
    {
      id: "business",
      name: "Business model",
      weight: 15,
      blurb: "Who pays, and how will you reach your first customers?",
      strength: "There's a clear path to revenue and to your first customers.",
      weakness: "It's unclear who will pay, or how you'll reach them.",
      tip: "Ask 5 potential customers to pay or pre-order, even a small amount. And pick one channel for your first 100 customers and test it this week.",
      questions: [
        {
          id: "pay",
          text: "Who pays, and how willing are they?",
          options: [
            { label: "It's unclear who would pay", score: 0, critical: true,
              flag: "There's no clear path to revenue yet." },
            { label: "Users, but they expect it to be free (ads, or \"figure it out later\")", score: 1 },
            { label: "Consumers would pay a small amount", score: 2 },
            { label: "Businesses would pay because it saves or makes them money", score: 4 },
          ],
        },
        {
          id: "distribution",
          text: "How will you reach your first 100 customers?",
          options: [
            { label: "Not sure yet, or \"it'll go viral\"", score: 0,
              flag: "No plan to reach customers. Great products die without distribution." },
            { label: "Paid ads", score: 1 },
            { label: "Content, SEO or a community I'd build", score: 2 },
            { label: "I already have access: an audience, a network or a partner", score: 4 },
          ],
        },
      ],
    },
    {
      id: "founder",
      name: "Founder fit",
      weight: 15,
      blurb: "Are you the right person to build this?",
      strength: "You're well placed to build this: you know the space and can ship.",
      weakness: "You may lack the insight into this space, or the skills to build it.",
      tip: "Spend time where your customers are: work a shift, join their forums, shadow them. Find a co-founder or freelancer to fill your skill gaps.",
      questions: [
        {
          id: "fit",
          text: "How well do you know this problem?",
          options: [
            { label: "Not much, I just think it's a good idea", score: 0,
              flag: "You're an outsider to this problem, so your assumptions are untested." },
            { label: "I've researched it", score: 1 },
            { label: "I've seen it up close (a friend's or client's problem)", score: 2 },
            { label: "I've lived it, or worked in this industry for years", score: 4 },
          ],
        },
        {
          id: "skills",
          text: "Can you (or your team) build the first version?",
          options: [
            { label: "No, I'd need to hire someone or find a co-founder", score: 1 },
            { label: "Partly: I could make a rough no-code version", score: 2 },
            { label: "Yes, we have the skills to build it", score: 4 },
          ],
        },
      ],
    },
    {
      id: "feasibility",
      name: "Feasibility",
      weight: 10,
      blurb: "How hard is it to get a first version in front of users?",
      strength: "You can get a first version out quickly, with few blockers.",
      weakness: "Building the first version is slow, risky or heavily regulated.",
      tip: "Cut scope until you could ship something useful in 4 weeks. Fake the hard parts by hand (a \"concierge MVP\") before automating them.",
      questions: [
        {
          id: "mvp",
          text: "How long until people can try a first version?",
          options: [
            { label: "More than a year", score: 0,
              flag: "Over a year to a first version is a long time to go without feedback." },
            { label: "3–12 months", score: 1 },
            { label: "1–3 months", score: 3 },
            { label: "Less than a month", score: 4 },
          ],
        },
        {
          id: "risk",
          text: "Are there regulatory, legal or technical risks?",
          options: [
            { label: "Major: it needs licenses, approvals or unsolved technology", score: 0,
              flag: "Major regulatory or technical hurdles before you can launch." },
            { label: "Some, manageable with expert help", score: 2 },
            { label: "Minimal", score: 4 },
          ],
        },
      ],
    },
  ];

  // Ordered from highest to lowest threshold.
  const VERDICTS = [
    { id: "build", min: 80, label: "Build it",
      summary: "Strong fundamentals across the board. Get a first version in front of real users quickly." },
    { id: "validate", min: 65, label: "Promising: validate first",
      summary: "There's something here, but test a few key assumptions before you invest heavily." },
    { id: "risky", min: 50, label: "Risky: needs work",
      summary: "Some important pieces are missing. Close the biggest gaps before you write much code." },
    { id: "rethink", min: 0, label: "Rethink it",
      summary: "As it stands, this idea has serious gaps. Revisit the problem or the customer before building." },
  ];

  return { CATEGORIES, VERDICTS, MAX_OPTION_SCORE, CRITICAL_CAP };
});
