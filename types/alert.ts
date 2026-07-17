// types/alert.ts
// Shared TypeScript type mirroring the Supabase `alerts` table schema.

export type Sector = "Medicare" | "Medicaid" | "Commercial";

export type EngagementImpact =
  | "Omnichannel Compliance"
  | "Quality & Star Ratings"
  | "Medicaid Redeterminations"
  | "SDoH"
  | "Health Risk Assessments";

export interface Alert {
  id: string;
  title: string;
  original_url: string;
  sector: Sector;
  engagement_impact: EngagementImpact;
  summary: string;
  effective_date: string | null;
  created_at: string;
}

export const ALL_SECTORS: Sector[] = ["Medicare", "Medicaid", "Commercial"];

export const ALL_IMPACTS: EngagementImpact[] = [
  "Omnichannel Compliance",
  "Quality & Star Ratings",
  "Medicaid Redeterminations",
  "SDoH",
  "Health Risk Assessments",
];
