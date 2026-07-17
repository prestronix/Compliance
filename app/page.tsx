// app/page.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Main Dashboard — Server Component
//
// Data fetching is done on the server using the anon Supabase client.
// Filtering is driven by URL search params (sector, impact) which are set
// by the client-side <FilterBar /> component via router.push().
// This gives fully server-rendered, URL-shareable filtered views.
// ─────────────────────────────────────────────────────────────────────────────
import { Suspense } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export const dynamic = "force-dynamic";

import type { Alert, Sector, EngagementImpact } from "@/types/alert";
import { AlertCard } from "@/components/AlertCard";
import { FilterBar } from "@/components/FilterBar";
import { StatsHeader } from "@/components/StatsHeader";
import { EmptyState } from "@/components/EmptyState";
import { AlertCardSkeleton } from "@/components/AlertCardSkeleton";
import { ShieldAlert, Zap } from "lucide-react";

// ── Helpers ───────────────────────────────────────────────────────────────────
function sevenDaysAgo(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 14);
  return d.toISOString();
}

// ── Data fetching ─────────────────────────────────────────────────────────────
async function getAlerts(sector?: Sector, impact?: EngagementImpact, type: string = "regulatory"): Promise<Alert[]> {
  // NOTE: We use the browser client here because Next.js Server Components
  // can call it server-side. The anon key is safe — RLS permits read access only.
  const supabase = createBrowserSupabaseClient();

  let query = supabase
    .from("alerts")
    .select("*")
    .gte("created_at", sevenDaysAgo())   // Last 7 days only
    .order("created_at", { ascending: false })
    .limit(100);

  if (type === "market_news") {
    query = query.like("original_url", "%news.google.com%");
  } else {
    query = query.not("original_url", "like", "%news.google.com%");
  }

  if (sector) query = query.eq("sector", sector);
  if (impact) query = query.eq("engagement_impact", impact);

  const { data, error } = await query;

  if (error) {
    console.error("[dashboard] Supabase fetch error:", error.message);
    return [];
  }

  return (data ?? []) as Alert[];
}

// ── All-alerts fetch for stats (ignores filters, same 7-day window) ──────────
async function getAllAlertsForStats(type: string = "regulatory"): Promise<Alert[]> {
  const supabase = createBrowserSupabaseClient();
  let query = supabase
    .from("alerts")
    .select("id,sector")
    .gte("created_at", sevenDaysAgo())   // Last 7 days only
    .order("created_at", { ascending: false })
    .limit(500);

  if (type === "market_news") {
    query = query.like("original_url", "%news.google.com%");
  } else {
    query = query.not("original_url", "like", "%news.google.com%");
  }

  const { data } = await query;
  return (data ?? []) as Alert[];
}

// ── Page ──────────────────────────────────────────────────────────────────────
interface PageProps {
  searchParams: Promise<{
    sector?: string;
    impact?: string;
    type?: string;
  }>;
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const sector = params.sector as Sector | undefined;
  const impact = params.impact as EngagementImpact | undefined;
  const type = params.type || "regulatory";

  // Parallel fetch: filtered alerts + all alerts for stats
  const [alerts, allAlerts] = await Promise.all([
    getAlerts(sector, impact, type),
    getAllAlertsForStats(type),
  ]);

  const isFiltered = !!(sector || impact);

  return (
    <div className="min-h-screen">
      {/* ── Sticky Navigation Bar ── */}
      <header
        id="site-header"
        className="border-b border-border/40 bg-background/70 backdrop-blur-xl sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/15 p-1.5">
              <ShieldAlert className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-foreground tracking-tight leading-none">
                Compliance Intelligence
              </h1>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">
                Healthcare Member Engagement
              </p>
            </div>
          </div>

          {/* Live indicator */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="hidden sm:inline">Updates daily · 07:00 UTC</span>
            <Zap className="h-3.5 w-3.5 text-primary sm:hidden" />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* ── Page heading & Tabs ── */}
        <div className="animate-fade-in flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-gradient mb-1">
              {type === "market_news" ? "Market Movements" : "Regulatory Alerts"}
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl">
              {type === "market_news" 
                ? "Real-time news on health plan market exits, entries, and expansions."
                : "AI-curated CMS & HHS updates from the last 14 days, relevant to health plan member engagement strategy."}
            </p>
          </div>
          <div className="flex bg-secondary/50 p-1 rounded-lg shrink-0">
            <a 
              href="?type=regulatory" 
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${type !== "market_news" ? "bg-background text-foreground shadow-sm ring-1 ring-border" : "text-muted-foreground hover:text-foreground"}`}
            >
              Regulatory
            </a>
            <a 
              href="?type=market_news" 
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${type === "market_news" ? "bg-background text-foreground shadow-sm ring-1 ring-border" : "text-muted-foreground hover:text-foreground"}`}
            >
              Market News
            </a>
          </div>
        </div>

        {/* ── Stats row ── */}
        <StatsHeader alerts={allAlerts} />

        {/* ── Two-column layout: filter sidebar + card feed ── */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Sidebar */}
          <aside
            id="filter-sidebar"
            className="w-full lg:w-72 shrink-0 lg:sticky lg:top-24"
            aria-label="Filter panel"
          >
            <Suspense>
              <FilterBar />
            </Suspense>

            {/* Active filter summary */}
            {isFiltered && (
              <div className="mt-3 glass rounded-xl px-4 py-3 text-xs text-muted-foreground animate-fade-in">
                Showing{" "}
                <span className="text-foreground font-semibold">{alerts.length}</span>{" "}
                {alerts.length === 1 ? "alert" : "alerts"}
                {sector && (
                  <>
                    {" "}
                    in{" "}
                    <span className="text-foreground font-semibold">{sector}</span>
                  </>
                )}
                {impact && (
                  <>
                    {" "}
                    ·{" "}
                    <span className="text-foreground font-semibold">{impact}</span>
                  </>
                )}
              </div>
            )}
          </aside>

          {/* Card feed */}
          <section
            id="alerts-feed"
            className="flex-1 min-w-0"
            aria-label="Compliance alert feed"
            aria-live="polite"
          >
            {alerts.length === 0 ? (
              <EmptyState isFiltered={isFiltered} />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {alerts.map((alert, index) => (
                  <AlertCard key={alert.id} alert={alert} index={index} />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ── Footer ── */}
        <footer className="border-t border-border/30 pt-8 text-center text-xs text-muted-foreground/50 space-y-1">
          <p>
            Powered by{" "}
            <span className="text-muted-foreground">Federal Register API</span> ·{" "}
            <span className="text-muted-foreground">Google Gemini</span> ·{" "}
            <span className="text-muted-foreground">Supabase</span> ·{" "}
            <span className="text-muted-foreground">Inngest</span>
          </p>
          <p>
            All summaries are AI-generated. Verify against original Federal Register documents
            before making compliance decisions.
          </p>
        </footer>
      </main>
    </div>
  );
}
