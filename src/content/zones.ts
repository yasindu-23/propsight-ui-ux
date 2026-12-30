import type { Property } from "@/lib/app-store";

export type ZoneRisk = "High" | "Medium" | "Low";
type ZoneResult = {
  headline: string;
  text: string;
  risks: { id: "flood" | "hurricane" | "wildfire"; label: string; level: ZoneRisk }[];
};

const risks = (flood: ZoneRisk, hurricane: ZoneRisk, wildfire: ZoneRisk): ZoneResult["risks"] => [
  { id: "flood", label: "Flood", level: flood },
  { id: "hurricane", label: "Hurricane", level: hurricane },
  { id: "wildfire", label: "Wildfire", level: wildfire },
];

/**
 * SAMPLE results for the demo's US addresses, not real map data. Replace `zonesFor` with a real lookup
 * (FEMA flood map service and similar) when there is a backend.
 */
const samples: Record<string, ZoneResult> = {
  "221 ocean avenue|90402": {
    headline: "Outside the high-risk flood zone",
    text: "FEMA Zone X. Flood insurance is usually optional here.",
    risks: risks("Low", "Low", "Medium"),
  },
  "48 elm street|78701": {
    headline: "In a high-risk flood zone",
    text: "FEMA Zone AE. Most lenders ask for flood insurance here.",
    risks: risks("High", "Low", "Medium"),
  },
  "9 harbor view drive|33131": {
    headline: "In a high-risk flood zone",
    text: "FEMA Zone AE. Most lenders ask for flood insurance here.",
    risks: risks("High", "High", "Low"),
  },
};

/** null = no data. Never guess a risk level for an address we don't know. */
export const zonesFor = (p: Property): ZoneResult | null => samples[`${p.street.trim().toLowerCase()}|${p.postcode.trim()}`] ?? null;
