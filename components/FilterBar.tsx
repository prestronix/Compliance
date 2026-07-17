"use client";
// components/FilterBar.tsx
// Client Component: updates URL search params for server-side filtering.
// No client-side data fetching — the Server Component page re-renders on param change.

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback } from "react";
import { cn } from "@/lib/utils";
import { ALL_SECTORS, ALL_IMPACTS } from "@/types/alert";
import type { Sector, EngagementImpact } from "@/types/alert";
import { X, SlidersHorizontal } from "lucide-react";

// ── Sector pill colours ──────────────────────────────────────────────────────
const SECTOR_PILL: Record<Sector, string> = {
  Medicare:
    "sector-medicare border hover:shadow-[0_0_10px_hsl(217_91%_60%/0.3)]",
  Medicaid:
    "sector-medicaid border hover:shadow-[0_0_10px_hsl(158_64%_52%/0.3)]",
  Commercial:
    "sector-commercial border hover:shadow-[0_0_10px_hsl(270_67%_65%/0.3)]",
};

// ── Impact pill colours ──────────────────────────────────────────────────────
const IMPACT_PILL: Record<EngagementImpact, string> = {
  "Omnichannel Compliance": "impact-omnichannel border",
  "Quality & Star Ratings": "impact-star border",
  "Medicaid Redeterminations": "impact-redeterminations border",
  SDoH: "impact-sdoh border",
  "Health Risk Assessments": "impact-hra border",
};

// ── Short display labels ─────────────────────────────────────────────────────
const IMPACT_LABELS: Record<EngagementImpact, string> = {
  "Omnichannel Compliance": "Omnichannel",
  "Quality & Star Ratings": "Star Ratings",
  "Medicaid Redeterminations": "Redeterminations",
  SDoH: "SDoH",
  "Health Risk Assessments": "HRA",
};

export function FilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeSector = searchParams.get("sector") as Sector | null;
  const activeImpact = searchParams.get("impact") as EngagementImpact | null;

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  const handleSector = (sector: Sector) => {
    updateParam("sector", activeSector === sector ? null : sector);
  };

  const handleImpact = (impact: EngagementImpact) => {
    updateParam("impact", activeImpact === impact ? null : impact);
  };

  const clearAll = () => {
    router.push(pathname, { scroll: false });
  };

  const hasFilters = activeSector || activeImpact;

  return (
    <div
      id="filter-bar"
      className="glass rounded-2xl p-5 space-y-4"
      role="search"
      aria-label="Filter alerts"
    >
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground/80">
          <SlidersHorizontal className="h-4 w-4 text-primary/70" />
          Filters
        </div>
        {hasFilters && (
          <button
            id="clear-filters-btn"
            onClick={clearAll}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Clear all filters"
          >
            <X className="h-3 w-3" />
            Clear all
          </button>
        )}
      </div>

      {/* Sector pills */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
          Sector
        </p>
        <div className="flex flex-wrap gap-2">
          {ALL_SECTORS.map((sector) => (
            <button
              key={sector}
              id={`filter-sector-${sector.toLowerCase()}`}
              onClick={() => handleSector(sector)}
              aria-pressed={activeSector === sector}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200",
                SECTOR_PILL[sector],
                activeSector === sector
                  ? "ring-2 ring-current ring-offset-1 ring-offset-background scale-105"
                  : "opacity-70 hover:opacity-100"
              )}
            >
              {sector}
            </button>
          ))}
        </div>
      </div>

      {/* Impact area pills */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
          Impact Area
        </p>
        <div className="flex flex-wrap gap-2">
          {ALL_IMPACTS.map((impact) => (
            <button
              key={impact}
              id={`filter-impact-${impact.toLowerCase().replace(/\s+/g, "-").replace(/&/g, "and")}`}
              onClick={() => handleImpact(impact)}
              aria-pressed={activeImpact === impact}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200",
                IMPACT_PILL[impact],
                activeImpact === impact
                  ? "ring-2 ring-current ring-offset-1 ring-offset-background scale-105"
                  : "opacity-70 hover:opacity-100"
              )}
            >
              {IMPACT_LABELS[impact]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
