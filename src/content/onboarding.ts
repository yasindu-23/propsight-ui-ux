import type { Country, Intention } from "@/lib/app-store";

/** The same 9 steps as staging.propsights.io; owner moved Connect to 7 so area news and the AI report come last. Title = step list label = page heading. */
export const steps = [
  { n: 1, short: "Intention", cheer: "", title: "Set your intention", help: "", required: true },
  { n: 2, short: "Goals", cheer: "", title: "What you're after", help: "Pick everything you'd like Propsights to do for you.", required: true },
  { n: 3, short: "Property", cheer: "", title: "Add your property", help: "Start with one property. You can add more later.", required: true },
  { n: 4, short: "Profile", cheer: "", title: "Build your profile", help: "Your name is shown to people you invite, like your accountant.", required: true },
  { n: 5, short: "Accountant", cheer: "", title: "Invite your accountant", help: "Everything in one place makes their work easier.", required: false },
  { n: 6, short: "Details", cheer: "", title: "Add to your property", help: "Add what you already have.", required: false },
  { n: 7, short: "Connect", cheer: "", title: "Connect your apps", help: "Pick the apps you already use. Records then arrive by themselves.", required: false },
  { n: 8, short: "Area news", cheer: "", title: "Turn on area intelligence", help: "We watch your suburb and tell you what changes.", required: false },
  { n: 9, short: "AI report", cheer: "", title: "See AI in action", help: "Propsights AI writes a report just for your property.", required: false },
] as const;

export const TOTAL_STEPS = steps.length;

/** The 9 steps shown as two short parts (owner: show 5, then the other 4), so the form never looks long. */
export const parts = [
  { n: 1, title: "The basics", from: 1, to: 5 },
  { n: 2, title: "The extras", from: 6, to: 9 },
] as const;

export const partOf = (n: number) => (n <= parts[0].to ? parts[0] : parts[1]);

export const intentions: { id: Intention; title: string; text: string }[] = [
  { id: "owner-occupier", title: "Owner-occupier", text: "I live in the property I own." },
  { id: "investor", title: "Investor", text: "I rent my property out and want good returns." },
  { id: "portfolio", title: "Portfolio owner", text: "I own several properties and want one view." },
  { id: "agent", title: "Agent", text: "I help owners buy, sell or lease." },
  { id: "manager", title: "Property manager", text: "I look after properties for owners." },
];

export const goals = [
  "Collect and organise expenses",
  "Remind me about tasks and renewals",
  "Research suburbs for investment",
  "Prepare accountant-ready reports",
  "Track my property's value",
  "Manage repairs and maintenance",
  "Keep documents in one place",
  "Work with my agent or manager",
];

export const heardFrom = ["Google search", "Social media", "A friend or family member", "My accountant", "My mortgage broker", "News or podcast", "Other"];

export const propertyTypes = ["House", "Apartment", "Townhouse", "Unit", "Villa", "Duplex", "Land", "Commercial"] as const;

export const regions: Record<Country, { label: string; dial: string; regionLabel: string; postLabel: string; regions: string[] }> = {
  AU: { label: "Australia", dial: "+61", regionLabel: "State", postLabel: "Postcode", regions: ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"] },
  US: {
    label: "United States",
    dial: "+1",
    regionLabel: "State",
    postLabel: "ZIP code",
    regions: ["AL", "AZ", "CA", "CO", "FL", "GA", "IL", "MA", "MI", "NC", "NJ", "NV", "NY", "OH", "OR", "PA", "TX", "VA", "WA"],
  },
};

/** Demo address search (stands in for Google Places; no API key needed). */
export const addressBook: { country: Country; street: string; suburb: string; state: string; postcode: string }[] = [
  { country: "AU", street: "25 Military Road", suburb: "Mosman", state: "NSW", postcode: "2088" },
  { country: "AU", street: "12 Bringelly Road", suburb: "Bringelly", state: "NSW", postcode: "2556" },
  { country: "AU", street: "8 Chapel Street", suburb: "Windsor", state: "VIC", postcode: "3181" },
  { country: "AU", street: "40 Brunswick Street", suburb: "Fortitude Valley", state: "QLD", postcode: "4006" },
  { country: "AU", street: "3 Marine Parade", suburb: "Cottesloe", state: "WA", postcode: "6011" },
  { country: "AU", street: "17 King William Street", suburb: "Adelaide", state: "SA", postcode: "5000" },
  { country: "US", street: "221 Ocean Avenue", suburb: "Santa Monica", state: "CA", postcode: "90402" },
  { country: "US", street: "48 Elm Street", suburb: "Austin", state: "TX", postcode: "78701" },
  { country: "US", street: "9 Harbor View Drive", suburb: "Miami", state: "FL", postcode: "33131" },
];

export const documentKinds = ["Lease", "Insurance", "Rates notice", "Strata", "Receipt or invoice", "Other"];

/** Guess a document's type from its file name; the user can change it. */
export function guessKind(name: string) {
  const n = name.toLowerCase();
  if (n.includes("lease") || n.includes("tenan")) return "Lease";
  if (n.includes("insur")) return "Insurance";
  if (n.includes("rate")) return "Rates notice";
  if (n.includes("strata")) return "Strata";
  if (n.includes("receipt") || n.includes("invoice")) return "Receipt or invoice";
  return "Other";
}

export const complianceKinds = ["Smoke alarm", "Gas safety", "Electrical safety", "Pool fence", "Insurance", "Strata compliance"];
export const taskCategories = ["Maintenance", "Lease", "Documents", "Financials", "Compliance"];

export const topics = [
  { id: "market", short: "Prices and sales", title: "Property market and news", text: "Homes sold nearby and what they went for.", popular: true },
  { id: "reports", short: "Suburb stats", title: "Suburb and market reports", text: "Average price and growth for your suburb.", popular: true },
  { id: "invest", short: "Rent prices", title: "Investment fundamentals", text: "What homes like yours rent for.", popular: true },
  { id: "people", short: "Who lives there", title: "Population and demographics", text: "Who is moving in and out of the area.", popular: false },
  { id: "environment", short: "Floods and new builds", title: "Environment and planning", text: "Flood zones, rezoning and big projects nearby.", popular: false },
];

export const frequencies = [
  { id: "Monthly", text: "One summary a month. Most people pick this." },
  { id: "Quarterly", text: "A full report every three months." },
];

export const integrations = [
  { id: "Gmail", kind: "Email", text: "Receipts and invoices from your inbox are filed for you." },
  { id: "Outlook", kind: "Email", text: "Receipts and invoices from your inbox are filed for you." },
  { id: "Google Drive", kind: "Storage", text: "Keep a copy of every document in your Drive." },
  { id: "Google Calendar", kind: "Calendar", text: "Renewals and tasks appear in your calendar." },
  { id: "Outlook Calendar", kind: "Calendar", text: "Renewals and tasks appear in your calendar." },
  { id: "Xero", kind: "Accounting", text: "Income and expenses sync with your books." },
  { id: "QuickBooks", kind: "Accounting", text: "Income and expenses sync with your books." },
];

/** One consistent set of sample figures for the demo report. Never two different numbers for one measure. */
export function sampleReport(suburb: string, country: Country) {
  const au = country === "AU";
  return {
    suburb,
    stats: [
      { label: "Median house price", value: au ? "$3,450,000" : "$1,280,000", change: "+4.2% in 12 months" },
      { label: "Median weekly rent", value: au ? "$1,450" : "$820", change: "+3.1% in 12 months" },
      { label: "Vacancy rate", value: "1.6%", change: "Tight market" },
      { label: "Days on market", value: "31", change: "6 days faster than last year" },
    ],
    // Each insight belongs to one area-news topic (step 8), so the report only shows what the user asked to watch.
    insights: [
      {
        topic: "invest",
        title: `Rents in ${suburb} are still rising`,
        text: "Weekly rents for houses rose again this quarter while vacancies stayed low. A rent review at your next lease renewal is worth considering.",
        source: { kind: "Provider", name: "Market data provider, Dec 2026" },
      },
      {
        topic: "market",
        title: "Fewer homes listed for sale",
        text: "Listings are down on last year, so buyers have less choice. This tends to hold prices steady.",
        source: { kind: "News", name: "Local property news, Dec 2026" },
      },
      {
        topic: "reports",
        title: "Prices beat the wider region",
        text: `Over 12 months, ${suburb} grew faster than the surrounding region, led by three and four bedroom houses.`,
        source: { kind: "Provider", name: "Market data provider, Dec 2026" },
      },
      {
        topic: "environment",
        title: "New transport upgrade approved nearby",
        text: "A bus corridor upgrade within 2 km was approved. Better transport links usually support values over time.",
        source: { kind: "Government", name: "State transport department, Nov 2026" },
      },
      {
        topic: "people",
        title: "More young families moving in",
        text: "The share of households with children rose since the last count, which usually lifts demand for houses near schools.",
        source: { kind: "Government", name: "National statistics office, 2026" },
      },
    ],
  };
}
