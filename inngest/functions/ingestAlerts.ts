// inngest/functions/ingestAlerts.ts
import { inngest } from "../client";
import { analyzeDocument } from "../../lib/gemini";
import { createServerSupabaseClient } from "../../lib/supabase/server";

interface FRDocument {
  document_number: string;
  title: string;
  abstract: string | null;
  html_url: string;
  effective_on: string | null;
}

interface FRApiResponse {
  count: number;
  results: FRDocument[];
}

function getSevenDaysAgoDateString(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 14);
  return d.toISOString().split("T")[0];
}

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

async function fetchFRDocuments(): Promise<FRDocument[]> {
  const query = [
    "conditions[agencies][]=health-and-human-services-department",   // correct slug
    "conditions[agencies][]=centers-for-medicare-medicaid-services", // correct slug
    `conditions[publication_date][gte]=${getSevenDaysAgoDateString()}`,
    `conditions[publication_date][lte]=${getTodayDateString()}`,
    "fields[]=document_number",
    "fields[]=title",
    "fields[]=abstract",
    "fields[]=html_url",
    "fields[]=effective_on",
    "per_page=100",
  ].join("&");

  const url = `https://www.federalregister.gov/api/v1/documents.json?${query}`;
  console.log(`[ingestAlerts] Fetching FR docs for last 7 days: ${url}`);

  const response = await fetch(url, {
    headers: { "User-Agent": "ComplianceDashboard/1.0" },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Federal Register API error: ${response.status} ${response.statusText} — ${body}`
    );
  }

  const data: FRApiResponse = await response.json();
  console.log(`[ingestAlerts] Fetched ${data.results.length} of ${data.count} docs for last 7 days`);
  return data.results.filter((doc) => doc.title?.trim());
}

export const ingestAlerts = inngest.createFunction(
  {
    id: "ingest-compliance-alerts",
    name: "Ingest Compliance Alerts from Federal Register",
    concurrency: { limit: 1 }, // [C1] Free tier: max 1 concurrent run
    retries: 2,
  },
  { cron: "0 7 * * *" }, // Daily at 07:00 UTC
  async ({ step }) => {
    // Fetch Federal Register documents for the last 7 days
    const documents = await step.run("fetch-fr-document-list", async () => {
      return fetchFRDocuments();
    });

    if (documents.length === 0) {
      return { processed: 0, inserted: 0 };
    }

    let insertedCount = 0;
    const supabase = createServerSupabaseClient();

    for (const doc of documents) {
      // [C2] Throttle: 10s sleep — Gemini free tier allows 15 RPM (1 req/4s min)
      // Using 10s gives a comfortable safety margin and stays well within limits.
      await step.sleep(`throttle-before-${doc.document_number}`, "10s");

      const result = await step.run(`process-doc-${doc.document_number}`, async () => {
        // Deduplication check before spending Gemini quota
        const { data: existing } = await supabase
          .from("alerts")
          .select("id")
          .eq("original_url", doc.html_url)
          .maybeSingle();

        if (existing) return { action: "skipped" } as const;

        const analysis = await analyzeDocument(
          doc.title,
          doc.abstract ?? "No abstract available."
        );

        if (!analysis) return { action: "discarded" } as const;

        const { error } = await supabase.from("alerts").insert({
          title: doc.title,
          original_url: doc.html_url,
          sector: analysis.sector,
          engagement_impact: analysis.engagement_impact,
          summary: analysis.summary,
          effective_date: doc.effective_on ?? null,
        });

        if (error) {
          console.error(`[ingestAlerts] Insert error: ${error.message}`);
          return { action: "error", reason: error.message } as const;
        }

        return { action: "inserted" } as const;
      });

      if (result.action === "inserted") insertedCount++;
    }

    return { processed: documents.length, inserted: insertedCount };
  }
);
