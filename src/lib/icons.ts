import {
  Banknote, Bath, Building2, CalendarClock, Droplets, FileCheck2, FileText, Flame, Hammer, HandCoins, Home, KeyRound, Landmark,
  LayoutGrid, Leaf, Paintbrush, PlugZap, Receipt, ReceiptText, Scale, ShieldCheck, Siren, Truck, UserRound, UsersRound, Wallet, Waves, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";

/*
 * One icon per kind of record (owner, 31 Dec 2026: professional icons that match the landing page).
 * Rows, tabs and filters all read from here, so "Insurance" looks the same on every page.
 */
const kinds: Record<string, LucideIcon> = {
  // Money
  Rent: KeyRound,
  "Other income": HandCoins,
  Management: UsersRound,
  "Loan interest": Landmark,
  Rates: ReceiptText,
  Utilities: Droplets,
  Insurance: ShieldCheck,
  Repairs: Wrench,
  // Documents
  Lease: KeyRound,
  "Rates notice": ReceiptText,
  Strata: Building2,
  "Receipt or invoice": Receipt,
  Invoices: Receipt,
  Legal: Scale,
  // Safety checks
  "Smoke alarm": Siren,
  "Gas safety": Flame,
  "Electrical safety": Zap,
  "Pool fence": Waves,
  "Strata compliance": Building2,
  // Trades
  Plumber: Bath,
  Electrician: PlugZap,
  Handyman: Hammer,
  Painter: Paintbrush,
  Gardener: Leaf,
  // Tasks
  Maintenance: Wrench,
  Documents: FileText,
  Financials: Wallet,
  Compliance: FileCheck2,
  // People
  "Property manager": UsersRound,
  Agent: UserRound,
  "Co-owner": Home,
  Tradesperson: Truck,
  Accountant: Banknote,
  // Homes
  House: Home,
  All: LayoutGrid,
  "Renewal date": CalendarClock,
};

export const iconOf = (kind: string | undefined, fallback: LucideIcon = FileText): LucideIcon => (kind && kinds[kind]) || fallback;
