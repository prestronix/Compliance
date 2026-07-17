import { inngest } from "../client";
import Parser from "rss-parser";
import { analyzeDocument } from "../../lib/gemini";
import { createServerSupabaseClient } from "../../lib/supabase/server";

const parser = new Parser();

export const ingestMarketNews = inngest.createFunction(
  { id: "compliance-dashboard-ingest-market-news" },
  { cron: "0 8 * * *" }, // Run daily at 8 AM
  async ({ step }) => {
    // [1] Fetch Google News RSS for Market Exits/Entries
    const feed = await step.run("fetch-google-news-rss", async () => {
      // Querying broadly for Medicare Advantage or Medicaid exits, pullouts, or entries
      const query = encodeURIComponent(`("Medicare Advantage" OR Medicaid) AND (exit OR "pull out" OR entry OR "new market")`);
      const url = `https://news.google.com/rss/search?q=${query}&hl=en-US&gl=US&ceid=US:en`;
      const parsedFeed = await parser.parseURL(url);
      // Take the top 10 most recent news items to process
      return parsedFeed.items.slice(0, 10);
    });

    if (!feed || feed.length === 0) {
      return { status: "no news found" };
    }

    // [2] AI Deduplication
    // Ask Gemini to group duplicate news articles into single distinct events
    const rawArticles = feed.map(item => ({
      title: item.title || "No Title",
      link: item.link || "",
      snippet: item.contentSnippet || item.content || item.title || ""
    })).filter(a => a.link !== "");

    const dedupedEvents = await step.run("deduplicate-news", async () => {
      // @ts-ignore
      const { deduplicateNews } = await import("../../lib/gemini");
      return await deduplicateNews(rawArticles);
    });

    const supabase = createServerSupabaseClient();
    let processedCount = 0;

    // [3] Process each unique market event
    for (const event of dedupedEvents) {
      if (!event.title || !event.original_url) continue;

      const result = await step.run(`process-news-${Buffer.from(event.original_url).toString("base64").substring(0, 20)}`, async () => {
        // Deduplication check
        const { data: existing } = await supabase
          .from("alerts")
          .select("id")
          .eq("original_url", event.original_url)
          .single();

        if (existing) {
          return { skipped: true, reason: "already exists" };
        }

        const contentStr = (event.title + " " + event.summary).toLowerCase();
        const sector = contentStr.includes("medicaid") ? "Medicaid" : 
                       contentStr.includes("medicare") ? "Medicare" : "Commercial";

        // Insert into Supabase directly
        const { error } = await supabase.from("alerts").insert({
          title: event.title,
          original_url: event.original_url,
          sector: sector,
          engagement_impact: "Omnichannel Compliance", // valid enum value to pass DB constraints
          summary: event.summary,
          effective_date: new Date().toISOString(),
        });

        if (error) {
          throw new Error(`Supabase insert failed: ${error.message}`);
        }

        return { inserted: true, title: event.title };
      });

      if (result && "inserted" in result && result.inserted) {
        processedCount++;
      }
    }

    return { status: "completed", processedCount };
  }
);
