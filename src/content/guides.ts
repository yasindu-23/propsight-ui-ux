import { Bell, Bot, Building2, Cloud, DollarSign, FileDown, FileText, Globe, Home, House, ImageIcon, LifeBuoy, LineChart, ListTodo, Mail, BarChart3, ShieldCheck, Sparkles, UserCheck, UserPlus, UserRound, Users, Wrench, type LucideIcon } from "lucide-react";

/*
 * Every how-to guide (owner, 30 Dec 2026), in one place: the "Guide me" popup in the header and the Help page
 * both read from here. A guide with `page` opens first when "Guide me" is pressed on that page.
 * `:id` in a link is the property the sidebar shows.
 */

export type GuideTopic = "setup" | "portfolio" | "property" | "reports";
export const guideTopics: { id: GuideTopic; label: string; icon: LucideIcon }[] = [
  { id: "portfolio", label: "Your portfolio", icon: Home },
  { id: "property", label: "Your property", icon: Building2 },
  { id: "setup", label: "Getting set up", icon: House },
  { id: "reports", label: "Reports and AI", icon: Sparkles },
];

export type Guide = {
  id: string;
  topic: GuideTopic;
  icon: LucideIcon;
  title: string;
  summary: string;
  /** What the page is good for. */
  can?: string[];
  steps: string[];
  href: string;
  cta: string;
  page?: string;
};

const page = (path: string) => ({ href: path, page: path });

export const guides: Guide[] = [
  /* ---------- Your portfolio ---------- */
  {
    id: "dashboard",
    topic: "portfolio",
    icon: Home,
    title: "Dashboard",
    summary: "Your whole portfolio on one page.",
    can: ["See its value, monthly income and compliance score.", "Follow the money coming in and going out.", "Finish what needs you today."],
    steps: ["Start with “Needs your attention”. The soonest is first.", "Press the tick when a task is done.", "Pick a property to see its details."],
    ...page("/dashboard"),
    cta: "Open the dashboard",
  },
  {
    id: "properties",
    topic: "portfolio",
    icon: Building2,
    title: "Properties",
    summary: "Every home you own, with its value, rent and yield.",
    can: ["Search and sort your properties.", "Add a new one in a minute.", "Archive one you've sold and keep its records."],
    steps: ["Press Add property and enter the address.", "Open a property to see its sections.", "To archive it, open it and press Edit details."],
    ...page("/properties"),
    cta: "Open Properties",
  },
  {
    id: "tasks",
    topic: "portfolio",
    icon: ListTodo,
    title: "Tasks",
    summary: "Every to-do across your properties in one list.",
    can: ["See what's due soon.", "Filter by property, priority or type.", "Describe a task and have the form filled in."],
    steps: ["Press Add task.", "Type it in your own words, for example “Clean the gutters by Friday”, and press Fill in.", "Check the details and save."],
    ...page("/tasks"),
    cta: "Open Tasks",
  },
  {
    id: "alerts",
    topic: "portfolio",
    icon: Bell,
    title: "Alerts",
    summary: "Renewals, due tasks and repairs, before they're late.",
    can: ["See what's coming up in one place.", "Show only what you haven't read."],
    steps: ["Press the bell in the header for a quick look.", "Open an alert to go straight to the record."],
    ...page("/alerts"),
    cta: "Open Alerts",
  },
  {
    id: "messages",
    topic: "portfolio",
    icon: Mail,
    title: "Messages",
    summary: "Talk to your tenants, manager and accountant.",
    can: ["Keep every conversation in one place.", "Write to one person or several at once.", "Attach a photo or a document."],
    steps: ["Press New message and pick who it's for.", "Choose a topic, write your message and send it."],
    ...page("/messages"),
    cta: "Open Messages",
  },
  {
    id: "ai-inbox",
    topic: "portfolio",
    icon: Sparkles,
    title: "AI Inbox",
    summary: "Forward a bill and it's read and filed for you.",
    can: ["Get your own address for property mail.", "See where each email was filed."],
    steps: ["Turn on your inbox and copy the address.", "Forward a bill or notice to it.", "Check where it was filed."],
    ...page("/ai-inbox"),
    cta: "Open AI Inbox",
  },
  {
    id: "invest",
    topic: "portfolio",
    icon: LineChart,
    title: "Invest",
    summary: "Compare suburbs before you buy.",
    can: ["Rank suburbs by what matters to you.", "Compare up to three side by side.", "Keep a watchlist."],
    steps: ["Pick your goal and what matters to you.", "Tick two or three suburbs to compare them.", "Press the star to keep one on your watchlist."],
    ...page("/invest"),
    cta: "Open Invest",
  },

  /* ---------- Your property ---------- */
  {
    id: "overview",
    topic: "property",
    icon: Home,
    title: "Property overview",
    summary: "One page that sums up this property.",
    can: ["See its value, rent and status.", "Spot what's due soon.", "Change its details."],
    steps: ["Read the four numbers at the top.", "Press “View more” on any card to open that section."],
    ...page("/properties/:id"),
    cta: "Open the overview",
  },
  {
    id: "financials",
    topic: "property",
    icon: DollarSign,
    title: "Financials",
    summary: "Income, expenses, budgets, your home loan and profit.",
    can: ["Record money in and out.", "Set a budget and get a warning before you go over.", "Download reports for your accountant."],
    steps: ["Pick Income or Expenses and press Add.", "Describe it, for example “Plumber $180 yesterday”, or fill in the form.", "Open Budget to set a limit for each type of cost."],
    ...page("/properties/:id/financials"),
    cta: "Open Financials",
  },
  {
    id: "tenants",
    topic: "property",
    icon: UserCheck,
    title: "Tenants",
    summary: "Who lives here, what they pay and when the lease ends.",
    can: ["Track rent, bond and lease dates.", "Keep the lease and other papers with each tenant."],
    steps: ["Press Add tenant and enter the lease details.", "Press Documents on their card to add the lease."],
    ...page("/properties/:id/tenants"),
    cta: "Open Tenants",
  },
  {
    id: "maintenance",
    topic: "property",
    icon: Wrench,
    title: "Maintenance",
    summary: "Repairs and quotes, from the first call to the invoice.",
    can: ["Log a repair and book a date.", "Break a job into steps and tick them off.", "Accept or decline quotes."],
    steps: ["Press New maintenance and say what needs fixing.", "Open Steps on a job to plan it.", "Press Mark fixed when it's done. It moves to Previous."],
    ...page("/properties/:id/maintenance"),
    cta: "Open Maintenance",
  },
  {
    id: "compliance",
    topic: "property",
    icon: ShieldCheck,
    title: "Compliance",
    summary: "Never miss a safety check or a renewal.",
    can: ["See what's overdue or due soon.", "Keep a history of every past check."],
    steps: ["Press Add compliance and set the renewal date.", "When a check is done, press Mark complete and set the next date.", "Press the clock to see earlier checks."],
    ...page("/properties/:id/compliance"),
    cta: "Open Compliance",
  },
  {
    id: "documents",
    topic: "property",
    icon: FileText,
    title: "Documents",
    summary: "Leases, insurance and bills, sorted by type.",
    can: ["Find a document in seconds.", "Choose who can read each one."],
    steps: ["Press Add document and choose a file.", "Press a document to see its details or share it."],
    ...page("/properties/:id/documents"),
    cta: "Open Documents",
  },
  {
    id: "gallery",
    topic: "property",
    icon: ImageIcon,
    title: "Gallery",
    summary: "Photos that show the property's condition over time.",
    steps: ["Pick an album: annual or maintenance.", "Add your photos.", "Use them later to show what changed."],
    ...page("/properties/:id/gallery"),
    cta: "Open the gallery",
  },
  {
    id: "team",
    topic: "property",
    icon: Users,
    title: "Team",
    summary: "Who can see this property, and their role.",
    steps: ["Press Invite.", "Enter their name and email, and pick a role.", "They join once they accept. You can remove them at any time."],
    ...page("/properties/:id/team"),
    cta: "Open Team",
  },
  {
    id: "insights",
    topic: "property",
    icon: BarChart3,
    title: "Insights",
    summary: "What helps or holds back your rent and value.",
    steps: ["Look at how the value has moved.", "Read what helps and what holds it back."],
    ...page("/properties/:id/insights"),
    cta: "Open Insights",
  },
  {
    id: "area",
    topic: "property",
    icon: Globe,
    title: "Area intelligence",
    summary: "News about your suburb that could affect your property.",
    steps: ["Pick the topics you care about.", "Choose how often you want a report.", "Open a report to read it in full."],
    ...page("/properties/:id/area-intelligence"),
    cta: "Open Area intelligence",
  },

  /* ---------- Getting set up ---------- */
  {
    id: "add-property",
    topic: "setup",
    icon: House,
    title: "Add a property",
    summary: "Put in your address and a few details so Propsights can track it.",
    steps: ["Start typing your address.", "Check the bedrooms, bathrooms and car spaces.", "Press Save property."],
    href: "/properties/new",
    page: "/properties/new",
    cta: "Add a property",
  },
  {
    id: "invite-accountant",
    topic: "setup",
    icon: UserPlus,
    title: "Invite your accountant",
    summary: "Give your accountant access to the documents you choose to share.",
    steps: ["Open the accountant step in setup.", "Enter their name and email. Their firm is optional.", "Press Invite. You can then message them from Messages."],
    href: "/onboarding/5",
    cta: "Invite your accountant",
  },
  {
    id: "connect-email",
    topic: "setup",
    icon: Cloud,
    title: "Connect your apps",
    summary: "Let Propsights find bills, rates notices and receipts for you.",
    can: ["Link email, accounting, calendar and storage.", "Disconnect any of them at any time."],
    steps: ["Pick an app, for example Gmail or Xero.", "Press Connect and approve access.", "We only read property-related emails."],
    ...page("/integrations"),
    cta: "Open Integrations",
  },
  {
    id: "area-intelligence",
    topic: "setup",
    icon: Globe,
    title: "Turn on area intelligence",
    summary: "Get news about your suburb that could affect your property.",
    steps: ["Open the area intelligence step in setup.", "Turn it on and pick the topics you care about.", "Choose how often you want updates."],
    href: "/onboarding/7",
    cta: "Set up area intelligence",
  },
  {
    id: "profile",
    topic: "setup",
    icon: UserRound,
    title: "Your profile",
    summary: "Your details, sign-in, plan and notifications.",
    steps: ["Pick a section from the list.", "Change what you need. Switches save straight away."],
    ...page("/profile"),
    cta: "Open your profile",
  },

  /* ---------- Reports and AI ---------- */
  {
    id: "ask-ai",
    topic: "reports",
    icon: Bot,
    title: "Ask the AI assistant",
    summary: "Ask questions about your property in your own words.",
    steps: ["Open AI Workspace, or press the chat button on any page.", "Pick a suggested question or type your own.", "Answers come from your own records and say where the facts came from."],
    ...page("/assistant"),
    cta: "Open AI Workspace",
  },
  {
    id: "ai-report",
    topic: "reports",
    icon: FileText,
    title: "Read your AI report",
    summary: "A plain-English summary of your property, its area and what to do next.",
    steps: ["Open your report.", "Read the summary at the top first.", "Each section says where its facts came from."],
    href: "/report",
    cta: "Open your report",
  },
  {
    id: "export-pdf",
    topic: "reports",
    icon: FileDown,
    title: "Save your report as a PDF",
    summary: "Keep a copy of your report or send it to someone.",
    steps: ["Open your report.", "Press Save as PDF.", "In the print window, choose Save as PDF as the destination."],
    href: "/report",
    cta: "Open your report",
  },
  {
    id: "help",
    topic: "reports",
    icon: LifeBuoy,
    title: "Get help",
    summary: "Report a problem or talk to our team.",
    steps: ["Tell us what went wrong in a sentence.", "Press Send report. You get a reference number.", "Or write to our team in Messages."],
    ...page("/help"),
    cta: "Open Help",
  },
];

/** The guide for the page someone is on, if it has one. */
export function guideFor(pathname: string) {
  const at = pathname.split("/");
  return guides.find((g) => {
    const p = g.page?.split("/");
    return p?.length === at.length && p.every((part, i) => part === at[i] || (part === ":id" && at[i] !== "new"));
  });
}

export const guideLink = (href: string, propertyId: string) => href.replace(":id", propertyId);
export const guideMatches = (g: Guide, query: string) => [g.title, g.summary, ...(g.can ?? []), ...g.steps].join(" ").toLowerCase().includes(query);
