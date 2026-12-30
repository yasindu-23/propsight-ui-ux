// All site copy lives here. Source: propsights-website-details.md (staging.propsights.io, 10 Dec 2026).

export type PillarId = "record" | "research" | "remind";

export const operator = "Operated by Axio360 Ventures Australia Pty Ltd (ACN 698 584 851), Sydney.";
export const privacyEmail = "admin@axio360ventures.io";
export const taxNote = "Australian prices include GST. US prices exclude sales tax, which is added where required.";

export const brand = {
  name: "Propsights",
  tagline: "AI property assistant for busy owners",
  markets: "Australia and USA",
  salesEmail: "info@propsights.io",
  version: "v1.0.0",
};

export const hero = {
  headline: "Your AI property assistant for busy owners.",
  sub: "While you build your wealth, Propsights records every expense, researches your market and reminds you of what matters. For owners in Australia and the USA.",
  primaryCta: "Start free trial",
  secondaryCta: "Book a demo",
  trialNote: "Full features. No card required.",
};

export const referral = "Invite a friend, get 200 AI queries free";

export const integrations = [
  { name: "Xero", kind: "Accounting" },
  { name: "QuickBooks", kind: "Accounting" },
  { name: "Google Drive", kind: "Storage" },
  { name: "Outlook", kind: "Email" },
  { name: "Gmail", kind: "Email" },
];

export type Feature = {
  slug: string;
  name: string;
  tagline: string;
  benefits: [string, string];
  /** Set when the feature is not in every plan (from the plan comparison). */
  plan?: string;
};

export type Pillar = {
  id: PillarId;
  verb: string;
  title: string;
  problem: string;
  problemDetail: string;
  solution: string;
  /** Small print shown under the tab content. */
  note?: string;
  features: Feature[];
};

export const pillars: Pillar[] = [
  {
    id: "record",
    verb: "Record",
    title: "Record everything",
    problem: "No time to record every expense.",
    problemDetail: "Over many years owners spend money on their property, but never claim everything.",
    solution:
      "Documents, invoices, repairs, expenses, maintenance history and decisions, kept in one place so nothing goes unclaimed at tax time.",
    features: [
      {
        slug: "financials",
        name: "Financials & performance",
        tagline: "Every expense recorded, so nothing goes unclaimed at tax time.",
        benefits: ["Claim more at tax time", "Know your real returns"],
      },
      {
        slug: "documents",
        name: "Documents & records",
        tagline: "Leases, insurance and contracts, found in seconds, years later.",
        benefits: ["No more lost paperwork", "Ready for sale or refinance"],
      },
      {
        slug: "maintenance",
        name: "Maintenance & compliance",
        tagline: "Approve quotes from your phone and never miss an inspection.",
        benefits: ["Fewer costly surprises", "Full repair history"],
      },
    ],
  },
  {
    id: "research",
    verb: "Research",
    title: "Research the market",
    problem: "No time to research the property market.",
    problemDetail: "Many owners never hear the important news about their area.",
    solution:
      "Property values, neighbourhood developments, local amenities and opportunities. Ask questions in plain English.",
    note: "AI answers are general information, not financial, tax, legal or property advice.",
    features: [
      {
        slug: "ai",
        name: "AI property intelligence",
        tagline: "Ask in plain English. Get answers from your own property data.",
        benefits: ["Instant answers", "Less time researching"],
      },
      {
        slug: "invest",
        name: "Invest research",
        tagline: "Understand your suburb, developments and opportunities.",
        benefits: ["Spot opportunities early", "Decide with confidence"],
      },
    ],
  },
  {
    id: "remind",
    verb: "Remind",
    title: "Remember what matters",
    problem: "No way to remember every important detail.",
    problemDetail: "Most owners never have an assistant to remind them.",
    solution: "Commitments, key dates, renewals and inspections, brought back to you when you need them.",
    features: [
      {
        slug: "dashboard",
        name: "Portfolio dashboard",
        tagline: "See every property and what needs doing, on one screen.",
        benefits: ["One place for everything", "Know what needs you today"],
      },
      {
        slug: "tasks",
        name: "Tasks & reminders",
        tagline: "Your assistant remembers every date, so you don't have to.",
        benefits: ["Never miss a deadline", "Peace of mind"],
      },
      {
        slug: "collaboration",
        name: "Owner-agent collaboration",
        tagline: "Your agent shares updates in the same place. No chasing emails.",
        benefits: ["Stay informed anywhere", "You control access"],
        plan: "Growth and above",
      },
    ],
  },
];

export const pillarById = (id: PillarId) => pillars.find((p) => p.id === id)!;

export const stakes = {
  title: "Years later, the small things change everything.",
  intro: "A forgotten receipt, a missed renewal or a development nearby can change your property's value, returns and tax.",
  items: [
    { name: "Value", text: "Developments, amenities and market shifts you didn't hear about." },
    { name: "Returns", text: "Expenses never claimed, and repairs that grew because they were missed." },
    { name: "Tax", text: "Records you can't find when your accountant, lender or buyer asks." },
  ],
};

/**
 * The whole process in four plain steps. The home page shows the first three as a teaser,
 * with the same titles and pictures, so both pages tell one story.
 */
export const steps = [
  {
    title: "Add your property",
    short: "Address, goals and a few details. It takes a few minutes.",
    text: "Enter the address, what you want from the property and a few details. It takes a few minutes.",
    art: "step-add-property",
  },
  {
    title: "Connect your records",
    short: "Link email, Drive or accounting. Propsights files the rest.",
    text: "Link your email, Google Drive or accounting software. Propsights finds invoices and documents and files them for you.",
    note: "Works with Xero, QuickBooks, Google Drive, Outlook and Gmail. Email access is read-only, and Drive access covers only the folders you choose.",
    art: "step-connect",
  },
  {
    title: "Get reminders and answers",
    short: "Key dates come to you. Ask anything in plain English.",
    text: "Renewals, inspections and key dates come to you before they're due. Ask about your property in plain English any time.",
    art: "step-work",
  },
  {
    title: "Decide with confidence",
    short: "Reports and suburb news help you plan your next move.",
    text: "Reports, financial summaries and news about your suburb help you plan your next move.",
    art: "step-decide",
  },
] as const;

export const featureArt: Record<string, string> = {
  financials: "feature-financials",
  documents: "feature-documents",
  maintenance: "feature-maintenance",
  ai: "feature-ai",
  invest: "feature-invest",
  dashboard: "feature-dashboard",
  tasks: "feature-tasks",
  collaboration: "feature-collaboration",
};


export const audiences = [
  {
    name: "Multi-property owners",
    problem: "Too much scattered information across many properties.",
    answer: "One assistant watching every property.",
  },
  {
    name: "Interstate owners",
    problem: "You can't drop by to check in.",
    answer: "Know what's happening wherever you live.",
  },
  {
    name: "Owners without an assistant",
    problem: "You handle everything yourself.",
    answer: "Propsights records, researches and reminds for you.",
  },
];

export const worksWith = ["Accountant", "Broker", "Property manager", "Buyer's agent"];

// Pricing ------------------------------------------------------------------

export type Plan = {
  id: string;
  name: string;
  quarterly: number;
  forWho: string;
  properties: string;
  popular?: boolean;
  highlights: string[];
};

export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    quarterly: 139,
    forWho: "Ideal for 1–3 properties",
    properties: "Up to 3 properties",
    highlights: ["Portfolio dashboard", "Expenses, documents & maintenance", "Tasks & reminders", "AI property assistant"],
  },
  {
    id: "growth",
    name: "Growth",
    quarterly: 179,
    forWho: "Busy owners active in property investment",
    properties: "Up to 10 properties",
    popular: true,
    highlights: ["Everything in Starter", "Advanced market report every 3 months", "Recent rents & sales nearby", "Forward receipts by email & agent collaboration"],
  },
  {
    id: "success",
    name: "Success",
    quarterly: 199,
    forWho: "Owners who want total control",
    properties: "Up to 16 properties",
    highlights: ["Everything in Growth", "Agent & supplier portals", "Investment performance & yield", "Priority support"],
  },
];

export const enterprise = {
  name: "Enterprise",
  forWho: "Portfolios of 16+ properties",
  text: "Priced around your portfolio, with onboarding, team roles and a dedicated account manager.",
  cta: "Contact us",
};

/** Yearly price used by the live site: quarterly × 4 × 0.8 */
export const yearly = (quarterly: number) => Math.round(quarterly * 4 * 0.8 * 100) / 100;

type Cell = boolean | string;
export const compareRows: { feature: string; values: [Cell, Cell, Cell, Cell] }[] = [
  { feature: "Portfolio dashboard", values: [true, true, true, true] },
  { feature: "Expense records & financial summaries", values: [true, true, true, true] },
  { feature: "Maintenance tracking & repair history", values: [true, true, true, true] },
  { feature: "Documents vault: leases, insurance, contracts", values: [true, true, true, true] },
  { feature: "Tasks & key-date reminders", values: [true, true, true, true] },
  { feature: "AI property assistant", values: [true, true, true, true] },
  { feature: "Standard market report", values: ["Monthly", "Monthly", "Monthly", "Monthly"] },
  { feature: "Advanced market report", values: [false, "Every 3 months", "Every 3 months", "Every 3 months"] },
  { feature: "Recent rents and sales near your property", values: [false, true, true, true] },
  { feature: "Forward receipts by email, AI sorts them", values: [false, true, true, true] },
  { feature: "Owner–agent collaboration & shared updates", values: [false, true, true, true] },
  { feature: "Agent and supplier portals", values: [false, false, true, true] },
  { feature: "Full investment performance & yield tracking", values: [false, false, true, true] },
  { feature: "Priority support", values: [false, false, true, true] },
  { feature: "Custom portfolio and user limits", values: [false, false, false, true] },
  { feature: "Onboarding, migration and data import done for you", values: [false, false, false, true] },
  { feature: "Team access with roles and permissions", values: [false, false, false, true] },
  { feature: "Dedicated account manager", values: [false, false, false, true] },
  { feature: "Pricing for large or company-owned portfolios", values: [false, false, false, true] },
];

export const billingFaq = [
  { q: "Do I need a card for the free trial?", a: "No. Every plan starts with a free trial with full features." },
  { q: "What happens when my trial ends?", a: "You're never moved to a paid plan automatically. You only pay if you choose a plan." },
  { q: "Can I cancel any time?", a: "Yes. Cancel in your account settings. It takes effect at your next renewal date. Fees already paid are non-refundable." },
  { q: "What happens to my data if I cancel?", a: "It's kept for 90 days so you can come back or download it, then deleted." },
  { q: "Is tax included?", a: "Australian prices include GST. US prices exclude sales tax, which is added where required." },
  { q: "Will I be reminded before a yearly renewal?", a: "Yes. You get an email at least 30 days before an annual plan renews." },
  { q: "What if a payment fails?", a: "We retry for 14 days. After 14 days overdue the account is paused (your data is kept), and it's cancelled at 30 days. No late fees or interest." },
];

// Security -----------------------------------------------------------------

export const commitments = [
  { title: "No model training", text: "Your data is never used to train AI models." },
  { title: "No selling", text: "We never sell personal information or show targeted ads." },
  { title: "Only the folders you choose", text: "Google Drive access is limited to folders you pick." },
  { title: "You control deletion", text: "Delete any record, or your whole account, whenever you want." },
];

export const dataFacts = [
  { title: "Stored in your region", text: "Australian customers on AWS Australia. US and other customers on AWS US." },
  { title: "AI without retention", text: "AI answers are processed by OpenAI (US), with no retention and no training." },
  { title: "Daily encrypted backups", text: "Backups are encrypted and kept for 30 days." },
  { title: "Download everything, free", text: "Export all of your data yourself at any time." },
  { title: "Read-only email", text: "Mailbox sync is read-only. Only property emails are kept." },
];

export const subprocessors = [
  { name: "AWS", purpose: "Hosting, databases, files, backups", location: "AU or US, by customer" },
  { name: "OpenAI", purpose: "AI answers, document search, email sorting (no training, no retention)", location: "US" },
  { name: "Microsoft", purpose: "Email and Outlook Calendar sync, read-only email", location: "Where your mailbox is hosted", optional: true },
  { name: "Google", purpose: "Selected Drive folders, calendar events", location: "Where your Google data is hosted", optional: true },
  { name: "Xero", purpose: "Accounting sync", location: "Where your Xero org is hosted", optional: true },
  { name: "QuickBooks", purpose: "Accounting sync", location: "US (Intuit)", optional: true },
  { name: "TaxSnap", purpose: "Tax records and preparation", location: "AU or US", optional: true },
  { name: "Stripe", purpose: "Billing and payments", location: "US and other Stripe regions" },
];

export const doNotUpload = ["Tax file numbers or Social Security numbers", "Full bank or card numbers", "Health information", "Children's information"];

// Demo form ----------------------------------------------------------------

export const demoRoles = ["Property owner", "Property agent", "Manager", "Property investor", "Other"];
export const portfolioSizes = ["1–2 properties", "3–10 properties", "10+ properties"];

// Navigation -----------------------------------------------------------------

/** Top bar: only what a visitor needs (owner, 20 Dec 2026). The rest is on the home page and in the footer. */
export const nav = [{ href: "/plans", label: "Plans" }];

/** Footer keeps every page. */
export const pages = {
  why: { href: "/why-propsights", label: "Why Propsights" },
  features: { href: "/features", label: "Features" },
  how: { href: "/how-it-works", label: "How it works" },
  plans: { href: "/plans", label: "Plans" },
};

export const legalSections = {
  privacy: [
    "Who we are", "What we collect", "How we use it", "AI processing", "Connected accounts", "Sharing and subprocessors",
    "Where data is stored", "Security", "Retention", "Your rights", "Deleting your data", "Children", "Cookies",
    "Changes to this policy", "Contact us",
  ],
  terms: [
    "About this agreement", "Accounts", "Free trial", "Plans and billing", "Auto-renewal", "Price changes", "Failed payments",
    "Cancellation", "Refunds", "Your data", "Acceptable use", "AI outputs", "Third-party services", "Availability",
    "Intellectual property", "Confidentiality", "Liability", "Indemnity", "Termination", "General",
  ],
};

/**
 * The three main features, as the homepage and the welcome slides sell them.
 * Taglines are the owner's own lines (18 Dec 2026), put into English: value news brought to you,
 * all tax reports in one place, maintenance you won't forget.
 * Written with the copywriting skill (see .claude/product-marketing.md): each headline passes
 * "can you picture it / is it true / could a competitor say it". One line each (glance rule).
 * Area intelligence leads: it is the most valuable and most different job.
 */
export const mainFeatures = {
  title: "The three jobs of owning property, done for you.",
  /** "Why Propsights" (welcome slide 1 and the Why page intro): the hook that ties the three jobs together. */
  why: {
    kicker: "Why Propsights",
    title: "Owning property is work.",
    accent: "Let AI handle it.",
    line: "Value news, tax reports and maintenance, handled by one AI assistant.",
    art: "why-handled",
  },
  items: [
    {
      id: "research" as PillarId,
      eyebrow: "Area intelligence",
      problem: "You hear about changes near you too late.",
      headline: "What moves your property's value, brought to you.",
      line: "Price changes, new roads and local projects, sent to you with sources.",
      art: "value-news",
    },
    {
      id: "record" as PillarId,
      eyebrow: "Record",
      problem: "Tax time means hunting for receipts.",
      headline: "All your tax reports, in one place.",
      line: "Receipts and bills sorted as they come in, ready for your accountant.",
      art: "tax-reports",
    },
    {
      id: "remind" as PillarId,
      eyebrow: "Remind",
      problem: "Small repairs get forgotten until they're big.",
      headline: "Maintenance you won't forget.",
      line: "We remind you before each check or repair is due, so small jobs stay small.",
      art: "maintenance-reminder",
    },
  ],
} as const;
