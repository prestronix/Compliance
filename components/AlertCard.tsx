// components/AlertCard.tsx
// Individual compliance alert card with glassmorphism, glow hover, and
// staggered fade-in-up entrance animation.
import Link from "next/link";
import { ExternalLink, Calendar, Clock } from "lucide-react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SectorBadge } from "@/components/SectorBadge";
import { ImpactBadge } from "@/components/ImpactBadge";
import type { Alert } from "@/types/alert";
import { cn } from "@/lib/utils";

interface AlertCardProps {
  alert: Alert;
  index: number; // Used for staggered animation delay
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "No date";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function timeAgo(dateStr: string): string {
  const now = new Date();
  const past = new Date(dateStr);
  const diffMs = now.getTime() - past.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return formatDate(dateStr);
}

// Cap stagger at 5 classes to avoid growing class lists
const STAGGER_CLASSES = [
  "stagger-1",
  "stagger-2",
  "stagger-3",
  "stagger-4",
  "stagger-5",
];

export function AlertCard({ alert, index }: AlertCardProps) {
  const staggerClass = STAGGER_CLASSES[Math.min(index, STAGGER_CLASSES.length - 1)];

  return (
    <article
      id={`alert-${alert.id}`}
      className={cn(
        "opacity-0 animate-fade-in-up",
        staggerClass
      )}
    >
      <Card className="glass glow-hover h-full flex flex-col">
        {/* ── Header ── */}
        <CardHeader className="pb-3">
          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <SectorBadge sector={alert.sector} />
            <ImpactBadge impact={alert.engagement_impact} />
          </div>

          {/* Title */}
          <CardTitle className="text-base font-semibold leading-snug text-foreground/95 line-clamp-2">
            {alert.title}
          </CardTitle>
        </CardHeader>

        {/* ── Body (summary) ── */}
        <CardContent className="flex-1">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {alert.summary}
          </p>
        </CardContent>

        {/* ── Footer ── */}
        <CardFooter className="flex items-center justify-between gap-3 pt-4 border-t border-border/40">
          {/* Dates */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground/70">
            {alert.effective_date && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Effective {formatDate(alert.effective_date)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {timeAgo(alert.created_at)}
            </span>
          </div>

          {/* Federal Register link */}
          <Link
            href={alert.original_url}
            target="_blank"
            rel="noopener noreferrer"
            id={`alert-link-${alert.id}`}
            className="flex items-center gap-1.5 text-xs font-medium text-primary/80 hover:text-primary transition-colors shrink-0 group"
            aria-label={`Read full Federal Register document: ${alert.title}`}
          >
            <span className="group-hover:underline underline-offset-2">
              Federal Register
            </span>
            <ExternalLink className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </CardFooter>
      </Card>
    </article>
  );
}
