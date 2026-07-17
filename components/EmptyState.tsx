// components/EmptyState.tsx
// Shown when no alerts match the current filters.
import { ShieldCheck } from "lucide-react";

interface EmptyStateProps {
  isFiltered: boolean;
}

export function EmptyState({ isFiltered }: EmptyStateProps) {
  return (
    <div
      id="empty-state"
      className="flex flex-col items-center justify-center py-24 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="rounded-full bg-primary/10 p-5 mb-5">
        <ShieldCheck className="h-10 w-10 text-primary/60" />
      </div>
      <h3 className="text-lg font-semibold text-foreground/80 mb-2">
        {isFiltered ? "No alerts match your filters" : "No alerts yet"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-sm">
        {isFiltered
          ? "Try adjusting your sector or impact area filters to see more results."
          : "The ingestion pipeline runs daily at 07:00 UTC and shows the last 7 days of updates. Check back after the first run, or manually trigger it via the Inngest dashboard."}
      </p>
    </div>
  );
}
