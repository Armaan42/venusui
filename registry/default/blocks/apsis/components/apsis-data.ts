/**
 * Every word on the Apsis pages. Apsis, its customers and its people are made
 * up; the email addresses use the reserved `.example` domain.
 */

export const brand = {
  name: "Apsis",
  line: "The control room for AI agents",
  email: "hello@apsis.example",
  status: "All systems normal",
  uptime: "99.97% uptime, last 90 days",
  year: 2026,
}

/** A portrait from the image library, cropped square and served small. */
export function portrait(id: string, size = 640) {
  return `https://images.unsplash.com/photo-${id}?w=${size}&h=${size}&fit=crop&crop=faces&auto=format&q=75`
}

export const hero = {
  headline: "Everything falls into place.",
  intro:
    "Apsis is the control room for your AI agents. It hands each task to the agent best placed to do it, keeps what they learn in one shared memory, and stops for a person when the stakes are high.",
  primary: "Start free",
  secondary: "Book a walkthrough",
  cue: "Scroll to fall in",
}

/** The line that writes itself across the screen after the hero. */
export const statement = {
  lead: "Below the surface, a dozen agents work like one crew.",
  body: "One queue for every request, one memory they all read from, and one record of everything they did.",
}

/** Integrations. All made up, drawn as simple marks. */
export const integrations = {
  title: "Works with the tools your agents already use",
  items: [
    { name: "Northdesk", mark: "ring" },
    { name: "Forgehub", mark: "branch" },
    { name: "Ledgerline", mark: "bars" },
    { name: "Quillbox", mark: "quill" },
    { name: "Stackyard", mark: "stack" },
    { name: "Signalroom", mark: "pulse" },
    { name: "Tidepool", mark: "wave" },
    { name: "Cartwheel", mark: "wheel" },
    { name: "Pagewell", mark: "page" },
    { name: "Brightline", mark: "spark" },
  ],
} as const

export type Mark = (typeof integrations.items)[number]["mark"]

/** The console under the statement: someone asks, Apsis plans and hands out the work. */
export const consoleDemo = {
  chip: "Support is drafting a reply",
  heading: ["Your agents are sharp on their own", "and a mess together.", "Apsis turns them into one crew", "you can simply ask."],
  tabs: ["Dispatch", "Approve", "Trace", "Replay"] as const,
  placeholder: "Ask the crew for something…",
  conversations: [
    {
      ask: "Clear the refund backlog before Friday",
      plan: [
        { agent: "Support", text: "Sorting 148 refund tickets by order value" },
        { agent: "Ledger", text: "Checking each payout against the order" },
        { agent: "Support", text: "Drafting replies in the customer's language" },
        { agent: "You", text: "Refunds over $500 wait for your approval" },
      ],
      done: "Queued 148 tickets across 2 agents. 9 will need you.",
    },
    {
      ask: "Find out why checkout got slower this morning",
      plan: [
        { agent: "Ops", text: "Pulling p95 latency for checkout since 06:00" },
        { agent: "Coder", text: "Reading the 4 deploys that went out overnight" },
        { agent: "Research", text: "Matching the slowdown to the tax-rate change" },
      ],
      done: "Likely cause: the tax lookup in deploy 7f3a. Ops is preparing a rollback.",
    },
    {
      ask: "Write release notes for this week's changes",
      plan: [
        { agent: "Coder", text: "Collecting 23 merged changes since Monday" },
        { agent: "Writer", text: "Grouping them into fixes, features and polish" },
        { agent: "Writer", text: "Drafting notes in the house style" },
      ],
      done: "Draft ready in the docs folder. 3 lines are flagged for a human read.",
    },
  ],
}

export type Section = { id: string; label: string; title: string; body: string; points: { icon: string; text: string }[]; link: string }

export const features: Section[] = [
  {
    id: "dispatch",
    label: "Dispatch",
    title: "Every task lands with the right agent.",
    body: "Requests from your inbox, repos, tracker and API are scored against each agent's skills, tools, cost and current load, then handed over with everything the last agent learned.",
    points: [
      { icon: "scale", text: "Matched on skill and load" },
      { icon: "memory", text: "Memory travels with the task" },
      { icon: "plug", text: "Any model, any framework" },
    ],
    link: "How dispatch works",
  },
  {
    id: "checkpoints",
    label: "Checkpoints",
    title: "People sign off on the risky parts.",
    body: "Mark an action as risky once. Apsis pauses the run, shows exactly what would change, and carries on the moment someone you trust approves it.",
    points: [
      { icon: "shield", text: "Rules written as code" },
      { icon: "bell", text: "Approve from chat or the console" },
      { icon: "seal", text: "A signed record of every call" },
    ],
    link: "Set up checkpoints",
  },
  {
    id: "recorder",
    label: "Flight recorder",
    title: "Watch every step, then run it again.",
    body: "Each run is recorded: the prompts, tool calls, tokens, cost and every rule it was checked against. Replay any run against a new model before you switch.",
    points: [
      { icon: "pulse", text: "Time and cost for each step" },
      { icon: "rewind", text: "Replay in a sandbox" },
      { icon: "compare", text: "Compare runs across models" },
    ],
    link: "Open a sample run",
  },
]

/** The dispatch demo's map: where work comes from, and who can take it. */
export const dispatch = {
  sources: [
    { id: "inbox", label: "Inbox", tasks: ["Refund for order 4471", "Where is my parcel?", "Change billing address"] },
    { id: "repo", label: "Repo", tasks: ["Flaky test in checkout", "Review pull request 812", "Bump the image library"] },
    { id: "tracker", label: "Tracker", tasks: ["Write the onboarding email", "Size the export feature", "Triage 12 new bugs"] },
    { id: "api", label: "API", tasks: ["Summarise call transcript", "Score this lead", "Translate the help article"] },
  ],
  agents: [
    { id: "support", label: "Support", takes: ["inbox"] },
    { id: "coder", label: "Coder", takes: ["repo"] },
    { id: "writer", label: "Writer", takes: ["tracker", "api"] },
    { id: "research", label: "Research", takes: ["tracker", "api"] },
    { id: "ops", label: "Ops", takes: ["repo", "inbox"] },
  ],
  routedToday: 1932,
}

/** The checkpoint demo: safe calls go through, the risky one waits for you. */
export const checkpoint = {
  calls: [
    { tool: "read_dashboard", agent: "Ops" },
    { tool: "query_logs", agent: "Research" },
    { tool: "run_load_test", agent: "Coder" },
  ],
  request: {
    agent: "Ops",
    initials: "OP",
    wants: "Ops wants to",
    action: "Raise the rate limit on checkout-api",
    diff: [
      { sign: "+", text: "requests_per_min: 900 → 1400" },
      { sign: "-", text: "burst_allowance: 4 → 2" },
    ],
    reason: "Saturday's sale is running 37% above forecast. A higher limit keeps checkout under 250 ms.",
    rule: "rule · production changes need a person",
  },
}

/** The flight recorder demo: one run, step by step. Times are in seconds from the start. */
export const recording = {
  id: "run_51c9",
  title: "late delivery complaint",
  steps: [
    {
      name: "plan",
      agent: "Apsis",
      start: 0,
      end: 0.18,
      tokens: 410,
      cost: 0.0006,
      note: "Splits the complaint into checking the order, the courier and the reply.",
    },
    {
      name: "lookup_order",
      agent: "Support",
      start: 0.18,
      end: 0.52,
      tokens: 860,
      cost: 0.0011,
      note: "Finds order 4471 and the promised delivery date.",
    },
    {
      name: "track_parcel",
      agent: "Ops",
      start: 0.4,
      end: 0.95,
      tokens: 1220,
      cost: 0.0017,
      note: "Asks the courier where the parcel is: held at the depot since Tuesday.",
    },
    {
      name: "check_policy",
      agent: "Apsis",
      start: 0.95,
      end: 1.08,
      tokens: 290,
      cost: 0.0004,
      note: "Late by four days, so the customer is owed free shipping back.",
    },
    {
      name: "draft_reply",
      agent: "Writer",
      start: 1.08,
      end: 1.62,
      tokens: 1630,
      cost: 0.0024,
      note: "Writes an apology with the new delivery date and the refund.",
    },
    {
      name: "approval",
      agent: "You",
      start: 1.62,
      end: 1.86,
      tokens: 0,
      cost: 0,
      note: "Refunds are under the limit, so this one goes through on its own.",
    },
    {
      name: "send_reply",
      agent: "Support",
      start: 1.86,
      end: 2.04,
      tokens: 340,
      cost: 0.0005,
      note: "Sends the reply and closes the ticket.",
    },
  ],
}

export const testimonials = [
  {
    stat: "14 → 1",
    statLabel: "queues folded into one",
    quote:
      "We had fourteen agents on fourteen schedules, all stepping on each other. Apsis gave us one queue and one record of who did what. Our on-call got boring, which is the nicest thing I can say.",
    name: "Tomás Herrera",
    role: "Head of Platform",
    company: "Larkspur Health",
    photo: "1506794778202-cad84cf45f1d",
  },
  {
    stat: "6 days",
    statLabel: "from trial to production",
    quote:
      "Checkpoints were the reason legal said yes. Every risky action stops and asks, and the record is signed. We shipped our support agents in a week instead of a quarter.",
    name: "Elin Strand",
    role: "VP Customer Experience",
    company: "Northvale",
    photo: "1438761681033-6461ffad8d80",
  },
  {
    stat: "−41%",
    statLabel: "cost per resolved ticket",
    quote:
      "Dispatch sends the easy work to the small models and the hard work to the big ones. We stopped paying top rates to answer 'where is my parcel'.",
    name: "Martin Kowalczyk",
    role: "Engineering Manager",
    company: "Parcelpoint",
    photo: "1560250097-0b93528c311a",
  },
  {
    stat: "3.2 h",
    statLabel: "saved per engineer, every week",
    quote:
      "Replay is the feature I didn't know I needed. We test a new model against last week's hardest runs before anyone notices a change.",
    name: "Leila Haddad",
    role: "Staff Engineer",
    company: "Kitewing",
    photo: "1544005313-94ddf0286df2",
  },
]

export const numbers = {
  heading: ["Your agents already do the work.", "Apsis makes it count."],
  chip: "runs dispatched today",
  items: [
    { value: 9.4, decimals: 1, suffix: "M", label: "agent runs dispatched every month" },
    { value: 99.97, decimals: 2, suffix: "%", label: "control plane uptime, last 90 days" },
    { value: 72, decimals: 0, suffix: "s", label: "median wait for a human sign-off" },
    { value: -34, decimals: 0, suffix: "%", label: "cost per resolved task after a month" },
  ],
}

export type Plan = {
  name: string
  blurb: string
  monthly: number | null
  yearly: number | null
  unit: string
  features: string[]
  cta: string
  featured?: boolean
}

export const pricing = {
  heading: ["Priced per seat, not per token.", "Start free and grow when your agents do."],
  note: "Every plan includes dispatch, checkpoints and the flight recorder. Paying yearly saves 20%.",
  plans: [
    {
      name: "Solo",
      blurb: "For one builder wiring up their first agents.",
      monthly: 0,
      yearly: 0,
      unit: "free for good",
      features: ["3 agents", "5,000 runs a month", "7 days of recordings", "Community forum"],
      cta: "Start free",
    },
    {
      name: "Crew",
      blurb: "For teams running agents in production.",
      monthly: 36,
      yearly: 29,
      unit: "per seat / month",
      features: [
        "Unlimited agents",
        "120,000 runs a month",
        "Checkpoints and rules",
        "30 days of recordings and replay",
        "Single sign-on and audit log",
      ],
      cta: "Try it free for 14 days",
      featured: true,
    },
    {
      name: "Fleet",
      blurb: "For companies that need Apsis in their own cloud.",
      monthly: null,
      yearly: null,
      unit: "yearly contract",
      features: ["Your cloud or your servers", "Recordings kept as long as you need", "99.95% uptime promise", "A named engineer"],
      cta: "Talk to us",
    },
  ] satisfies Plan[],
  included: [
    { icon: "scale", title: "Dispatch", text: "Tasks matched to agents on skill, tools, cost and load." },
    { icon: "shield", title: "Checkpoints and rules", text: "Risky actions wait for a person, in chat or the console." },
    { icon: "pulse", title: "Flight recorder", text: "Every step timed and priced, ready to replay." },
    { icon: "lock", title: "Security", text: "Encrypted at rest and in transit. Data stays in the EU or US, your choice." },
  ],
  compare: [
    {
      group: "Usage",
      rows: [
        { label: "Agents", values: ["3", "Unlimited", "Unlimited"] },
        { label: "Runs a month", values: ["5,000", "120,000", "Custom"] },
        { label: "Seats", values: ["1", "Unlimited", "Unlimited"] },
        { label: "Recordings kept", values: ["7 days", "30 days", "Custom"] },
      ],
    },
    {
      group: "Dispatch",
      rows: [
        { label: "Skill and load matching", values: [true, true, true] },
        { label: "Shared memory", values: [true, true, true] },
        { label: "Spending limits", values: [false, true, true] },
        { label: "Replay", values: [false, true, true] },
        { label: "Bring your own model", values: [true, true, true] },
      ],
    },
    {
      group: "Checkpoints",
      rows: [
        { label: "Approve from chat", values: [false, true, true] },
        { label: "Rules as code", values: [false, true, true] },
        { label: "Approval chains", values: [false, false, true] },
      ],
    },
    {
      group: "Security and support",
      rows: [
        { label: "Personal data redaction", values: [false, true, true] },
        { label: "Single sign-on", values: [false, true, true] },
        { label: "Audit log export", values: [false, true, true] },
        { label: "Your own cloud", values: [false, false, true] },
        { label: "Uptime promise", values: ["None", "99.9%", "99.95%"] },
        { label: "Support", values: ["Forum", "Email, 1 working day", "Named engineer"] },
      ],
    },
  ] as { group: string; rows: { label: string; values: (string | boolean)[] }[] }[],
}

export const faq = {
  heading: "Questions we hear a lot",
  intro: "Still not sure where Apsis fits? Our engineers answer within a working day.",
  link: "Ask an engineer",
  items: [
    {
      q: "Which models and frameworks does Apsis work with?",
      a: "Any model you can call over an API, hosted or your own, and agents built with any framework. Apsis sits above them: it decides who does what and keeps the record, so you can swap a model without rewriting an agent.",
    },
    {
      q: "How does Apsis decide which agent gets a task?",
      a: "Each agent lists its skills and tools. Apsis scores every new task against them, then weighs cost and how busy each agent is. You can pin some work to an agent, or set a spending limit per task.",
    },
    {
      q: "Can agents act without a person checking?",
      a: "Yes, for anything you haven't marked as risky. Reading, searching and drafting usually run on their own; payments, deploys and emails to customers usually wait for a sign-off. You decide where that line is.",
    },
    {
      q: "Where does our data live?",
      a: "In the EU or the US, your choice, encrypted at rest and in transit. On the Fleet plan Apsis runs inside your own cloud and nothing leaves it.",
    },
    {
      q: "How long does it take to set up?",
      a: "Most teams connect their first agent in under an hour. Moving a whole fleet usually takes a week or two, and our engineers will help on any paid plan.",
    },
  ],
}

export const closing = {
  heading: "Start the descent.",
  body: ["Connect your first agent in under an hour.", "Free for up to three agents, no card needed."],
  primary: "Start free",
  secondary: "Read the docs",
}

export const about = {
  heading: "We build the pull that keeps agent teams together.",
  intro:
    "Apsis started in 2024, when our own agents kept tripping over each other. Today it runs agent teams for more than 260 companies, from two-person shops to hospitals.",
  facts: [
    { label: "Founded", value: "2024" },
    { label: "Offices", value: "Lisbon and Nairobi" },
    { label: "Team", value: "31 people" },
    { label: "Customers", value: "260+ companies" },
  ],
  storyTitle: "The agents were never the hard part.",
  story: [
    "We were running support, code review and on-call agents at our last company. Each one was good. Together they answered the same ticket twice, deployed over each other, and nobody could say who had changed what.",
    "So we wrote a dispatcher: one queue, one memory, and a rule that anything risky waits for a person. It worked well enough that friends asked to borrow it.",
    "Apsis is that dispatcher, rebuilt for teams that run dozens of agents and want to sleep at night.",
  ],
  principlesTitle: "Four things we hold to",
  principles: [
    { label: "Lanes", title: "Every agent should know its job.", text: "Clear skills and limits make a crew. Overlap makes noise." },
    {
      label: "Sign-off",
      title: "People decide what's risky.",
      text: "Agents can do a lot on their own. Money, customers and production wait for a yes.",
    },
    {
      label: "Record",
      title: "If you can't replay it, you can't trust it.",
      text: "Every run is recorded step by step, so a surprise becomes a test.",
    },
    {
      label: "Calm",
      title: "Good infrastructure is boring.",
      text: "We'd rather ship one quiet, reliable feature than three exciting ones.",
    },
  ],
  crewTitle: "The people behind it",
  crew: [
    {
      name: "Rafael Mendes",
      role: "Co-founder, CEO",
      bio: "Ran support engineering for a marketplace with 40 million users.",
      photo: "1500648767791-00dcc994a43e",
    },
    {
      name: "Chloe Brandt",
      role: "Co-founder, CTO",
      bio: "Built scheduling systems for two cloud providers.",
      photo: "1580489944761-15a19d654956",
    },
    {
      name: "Walter Price",
      role: "Head of Research",
      bio: "Spent ten years on planning and search before models could talk.",
      photo: "1472099645785-5658abf4ff4e",
    },
    { name: "Kofi Mensah", role: "Head of Design", bio: "Designs consoles people can read at 3 a.m.", photo: "1507003211169-0a1dd7228f2d" },
  ],
  careersTitle: "We're hiring people who like hard, quiet problems.",
  careers: [
    { role: "Founding Solutions Engineer", team: "Customers", place: "Lisbon" },
    { role: "Senior Backend Engineer", team: "Dispatch", place: "Remote, Europe" },
    { role: "Product Designer", team: "Console", place: "Nairobi" },
    { role: "Developer Advocate", team: "Community", place: "Remote, Europe or Africa" },
  ],
}

export const footer = {
  columns: [
    {
      title: "Product",
      links: [
        { label: "Dispatch", page: "home", hash: "#dispatch" },
        { label: "Checkpoints", page: "home", hash: "#checkpoints" },
        { label: "Flight recorder", page: "home", hash: "#recorder" },
        { label: "Pricing", page: "pricing", hash: "" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", page: "about", hash: "" },
        { label: "Careers", page: "about", hash: "#careers" },
        { label: "Contact", page: "mailto", hash: "" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Docs", page: "docs", hash: "" },
        { label: "Changelog", page: "docs", hash: "" },
        { label: "Privacy", page: "docs", hash: "" },
        { label: "Terms", page: "docs", hash: "" },
      ],
    },
  ],
} as const
