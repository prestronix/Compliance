// components/StatsHeader.tsx
// Summary stats row: total alerts + per-sector counts.
import { Activity, TrendingUp, Users, Building2 } from "lucide-react";
import type { Alert } from "@/types/alert";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  colorClass: string;
  bgClass: string;
}

function StatCard({ label, value, icon: Icon, colorClass, bgClass }: StatCardProps) {
  return (
    <div className={cn("glass rounded-2xl p-5 flex items-center gap-4", "glow-hover")}>
      <div className={cn("rounded-xl p-2.5", bgClass)}>
        <Icon className={cn("h-5 w-5", colorClass)} />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground tracking-tight">{value}</p>
        <p className="text-xs font-medium text-muted-foreground mt-0.5">{label}</p>
      </div>
    </div>
  );
}

interface StatsHeaderProps {
  alerts: Alert[];
}

export function StatsHeader({ alerts }: StatsHeaderProps) {
  const total = alerts.length;
  const medicare = alerts.filter((a) => a.sector === "Medicare").length;
  const medicaid = alerts.filter((a) => a.sector === "Medicaid").length;
  const commercial = alerts.filter((a) => a.sector === "Commercial").length;

  return (
    <div
      id="stats-header"
      className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      aria-label="Alert statistics"
    >
      <StatCard
        label="Total Alerts"
        value={total}
        icon={Activity}
        colorClass="text-primary"
        bgClass="bg-primary/10"
      />
      <StatCard
        label="Medicare"
        value={medicare}
        icon={TrendingUp}
        colorClass="text-[hsl(217_91%_68%)]"
        bgClass="bg-[hsl(217_91%_60%/0.1)]"
      />
      <StatCard
        label="Medicaid"
        value={medicaid}
        icon={Users}
        colorClass="text-[hsl(158_64%_52%)]"
        bgClass="bg-[hsl(158_64%_52%/0.1)]"
      />
      <StatCard
        label="Commercial"
        value={commercial}
        icon={Building2}
        colorClass="text-[hsl(270_67%_72%)]"
        bgClass="bg-[hsl(270_67%_65%/0.1)]"
      />
    </div>
  );
}
