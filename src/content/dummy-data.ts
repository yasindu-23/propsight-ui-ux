import type {
  Budget,
  ComplianceItem,
  DocItem,
  ExtraProperty,
  IssueItem,
  Loan,
  Member,
  PhotoItem,
  Quote,
  TaskItem,
  Tenant,
  Txn,
} from "@/lib/app-store";

/*
 * DUMMY DATA (owner, 30 Dec 2026). The only place sample records live.
 *
 * After an account is set up, every section the user left empty is filled from here, so no page looks bare.
 * Anything the user filled in themselves is never touched (see `fillSamples` in src/lib/app-store.ts).
 * Every record carries `sample: true`, so all of it can be removed in one click and none of it counts as
 * the user's own. People, phone numbers and emails are made up (example.com, reserved AU test numbers).
 *
 * To change what a new account sees, edit this file only.
 */

const DAY = 86_400_000;

/** A date n days from today (negative = in the past), as YYYY-MM-DD. */
function day(n: number) {
  const d = new Date(Date.now() + n * DAY);
  return iso(d);
}
function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** A day in the month n months ago. This month never goes past today. */
function monthDay(monthsAgo: number, date: number) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, date);
  return iso(d > now ? now : d);
}
const to = (n: number, step: number) => Math.round(n / step) * step;

export type SampleSet = {
  transactions: Txn[];
  loans: Loan[];
  tenants: Tenant[];
  issues: IssueItem[];
  repairHistory: IssueItem[];
  quotes: Quote[];
  compliance: ComplianceItem[];
  documents: DocItem[];
  photos: PhotoItem[];
  tasks: TaskItem[];
  team: Member[];
  budgets: Budget[];
};

/** A full set of sample records for one property, sized to its value so the numbers look right together. */
export function sampleRecords(p: ExtraProperty, value: number): SampleSet {
  const pid = p.id;
  const us = p.country === "US";
  const weekly = Math.max(250, to((value * 0.04) / 52, 10));
  const monthly = to((weekly * 52) / 12, 1);
  const own = <T extends object>(kind: string, list: T[]) => list.map((x, i) => ({ ...x, id: `sample-${kind}-${pid}-${i}`, propertyId: pid, sample: true }));

  /* ----- Money: twelve months of rent and the usual bills ----- */
  const txns: Omit<Txn, "id">[] = [];
  const balance = to(value * 0.45, 1000);
  const rate = 5.9;
  for (let m = 0; m < 12; m++) {
    txns.push({ kind: "income", what: "Rent received", category: "Rent", amount: monthly, date: monthDay(m, 1) });
    txns.push({ kind: "expense", what: "Management fee", category: "Management", amount: to(monthly * 0.06, 1), date: monthDay(m, 3) });
    txns.push({ kind: "expense", what: "Loan interest", category: "Loan interest", amount: to((balance * rate) / 1200, 1), date: monthDay(m, 5) });
    if (m % 3 === 1) txns.push({ kind: "expense", what: us ? "Property tax" : "Council rates", category: "Rates", amount: to(value * 0.0005, 1), date: monthDay(m, 12) });
    if (m % 3 === 2) txns.push({ kind: "expense", what: "Water bill", category: "Utilities", amount: 214 + m * 3, date: monthDay(m, 18) });
  }
  txns.push({ kind: "expense", what: "Landlord insurance", category: "Insurance", amount: to(value * 0.0011 + 400, 10), date: monthDay(7, 20) });
  txns.push({ kind: "expense", what: "Hot water service", category: "Repairs", amount: 320, date: monthDay(4, 22) });
  txns.push({ kind: "expense", what: "Gutter clean", category: "Repairs", amount: 280, date: monthDay(9, 9) });

  return {
    transactions: own("txn", txns),
    loans: own("loan", [{ lender: "Sample Bank", original: to(value * 0.6, 1000), balance, rate, repayment: to((balance * rate) / 1200 + balance * 0.0016, 10), started: day(-2190) }]),
    tenants: own("tenant", [
      { name: "Alex Morgan", email: "alex.morgan@example.com", phone: us ? "(555) 010-0142" : "0491 570 006", rent: weekly, bond: weekly * 4, start: day(-318), ends: day(47), status: "Current" as const, notes: "Prefers email. One small dog, approved." },
      { name: "Priya Nair", email: "priya.nair@example.com", phone: us ? "(555) 010-0177" : "0491 570 156", rent: to(weekly * 0.94, 10), bond: weekly * 4, start: day(-1060), ends: day(-330), status: "Past" as const, notes: "" },
    ]),
    issues: own("issue", [
      { title: "Leaking kitchen tap", notes: "Drips when turned off. Washer needs replacing.", priority: "Medium" as const, status: "Scheduled" as const, trade: "Plumber", date: day(6), steps: [{ id: "a", title: "Tell the tenant", done: true }, { id: "b", title: "Plumber visits", done: false }, { id: "c", title: "Check the invoice", done: false }] },
      { title: "Loose fence panel", notes: "Back fence, near the shed.", priority: "Low" as const, status: "Open" as const, trade: "Handyman", date: "" },
    ]),
    repairHistory: own("fixed", [
      { title: "Hot water service", notes: "Annual service, new valve fitted.", priority: "Medium" as const, status: "Done" as const, trade: "Plumber", date: monthDay(4, 22), cost: 320 },
      { title: "Gutter clean", notes: "Front and back.", priority: "Low" as const, status: "Done" as const, trade: "Handyman", date: monthDay(9, 9), cost: 280 },
    ]),
    quotes: own("quote", [
      { title: "Repaint front fence", trade: "Painter", amount: 640, date: day(-4), status: "Waiting" as const },
      { title: "Replace kitchen tap", trade: "Plumber", amount: 185, date: day(-2), status: "Waiting" as const },
    ]),
    compliance: own("check", [
      { title: "Smoke alarm check", kind: "Smoke alarm", checked: day(-340), renews: day(25), history: [{ id: "a", checked: day(-705), renews: day(-340), notes: "All alarms passed. One battery replaced." }] },
      { title: "Electrical safety check", kind: "Electrical safety", checked: day(-410), renews: day(320) },
      { title: "Building insurance", kind: "Insurance", checked: day(-210), renews: day(155) },
    ]),
    documents: own("doc", [
      { name: "Lease agreement.pdf", kind: "Lease", size: 412_000 },
      { name: "Building insurance policy.pdf", kind: "Insurance", size: 288_000 },
      { name: us ? "Property tax notice.pdf" : "Council rates notice.pdf", kind: "Rates notice", size: 156_000 },
      { name: "Hot water service invoice.pdf", kind: "Receipt or invoice", size: 94_000 },
    ]),
    photos: own("photo", [
      { name: "Front of the house", src: "/illustrations/hero-property.svg", album: "Annual" as const },
      { name: "Hot water service", src: "/illustrations/feature-maintenance.svg", album: "Maintenance" as const },
    ]),
    tasks: own("task", [
      { title: "Offer the tenant a lease renewal", category: "Lease", due: day(17), done: false, priority: "High" as const },
      { title: "Book the smoke alarm check", category: "Compliance", due: day(11), done: false, priority: "Medium" as const },
      { title: "Compare insurance quotes", category: "Financials", due: day(40), done: false, priority: "Low" as const },
    ]),
    team: own("member", [
      { name: "Jordan Lee", email: "jordan.lee@example.com", role: "Property manager", status: "Active" as const },
      { name: "Sam Carter", email: "sam.carter@example.com", role: "Tradesperson", status: "Invited" as const },
    ]),
    budgets: own("budget", [
      { category: "Management", amount: to(monthly * 0.07, 10), period: "Monthly" as const, alertAt: 90 },
      { category: "Loan interest", amount: to((balance * rate) / 1200 + 60, 50), period: "Monthly" as const, alertAt: 90 },
      { category: "Rates", amount: to(value * 0.0022, 100), period: "Yearly" as const, alertAt: 80 },
      { category: "Repairs", amount: 1500, period: "Yearly" as const, alertAt: 80 },
    ]),
  };
}

/** Conversations shown in Messages. */
export function sampleThreads(street: string) {
  return [
    {
      id: "sample-manager",
      name: "Jordan Lee",
      role: "Property manager",
      topic: "Maintenance",
      reply: "Thanks, noted. I'll sort it out and let you know.",
      text: `Hi, the plumber can look at the kitchen tap at ${street} next week. The quote is in Maintenance. Happy to go ahead?`,
      hoursAgo: 3,
    },
    {
      id: "sample-tenant",
      name: "Alex Morgan",
      role: "Tenant",
      topic: "Lease",
      reply: "Great, thank you!",
      text: "Hello, my lease ends soon and I'd love to stay another year. Could you send me the renewal terms?",
      hoursAgo: 27,
    },
  ];
}

/** AI inbox: mail that has been read and filed. */
export const sampleMail = [
  { id: "m1", from: "Council rates", subject: "Your rates notice for the next quarter", filed: "Rates", amount: 486 },
  { id: "m2", from: "Home insurer", subject: "Policy renewal: building and contents", filed: "Insurance", amount: 1320 },
  { id: "m3", from: "Plumber", subject: "Invoice: bathroom tap repair", filed: "Invoices", amount: 180 },
];

/** Invest: suburbs to explore. Illustration only, not market data. */
export const sampleSuburbs = [
  { name: "Brunswick", state: "VIC", median: 1_250_000, growth: 4.8, yield: 3.4, tags: ["Transport", "Price growth", "Good schools"] },
  { name: "Ipswich", state: "QLD", median: 620_000, growth: 9.1, yield: 4.9, tags: ["Rental yield", "Price growth", "Low vacancy"] },
  { name: "Parramatta", state: "NSW", median: 1_180_000, growth: 5.2, yield: 3.9, tags: ["Transport", "Low vacancy"] },
  { name: "Joondalup", state: "WA", median: 840_000, growth: 11.4, yield: 4.4, tags: ["Price growth", "Good schools", "Low flood risk"] },
  { name: "Glenelg", state: "SA", median: 1_050_000, growth: 6.3, yield: 3.6, tags: ["Low flood risk", "Transport"] },
  { name: "Hobart", state: "TAS", median: 700_000, growth: 2.1, yield: 4.6, tags: ["Rental yield", "Low vacancy"] },
];

/** Insights: what helps or holds back rent and value. Illustration only. */
export const sampleFactors = {
  rent: [
    { impact: "Helps" as const, label: "Few homes for rent nearby", detail: "Low vacancy means tenants have less choice." },
    { impact: "Helps" as const, label: "Close to transport", detail: "Homes near a train or bus line rent faster." },
    { impact: "Headwind" as const, label: "Older kitchen", detail: "Updated kitchens tend to rent for more." },
  ],
  value: [
    { impact: "Helps" as const, label: "Fewer homes for sale", detail: "Less competition when you sell." },
    { impact: "Helps" as const, label: "Good schools in the area", detail: "Families look here first." },
    { impact: "Headwind" as const, label: "Interest rates", detail: "Higher rates limit what buyers can borrow." },
  ],
};
