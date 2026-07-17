// components/SectorBadge.tsx
// Colour-coded badge for the three healthcare sectors.
import { Badge } from "@/components/ui/badge";
import type { Sector } from "@/types/alert";
import { cn } from "@/lib/utils";

const SECTOR_CONFIG: Record<Sector, { label: string; className: string; dot: string }> = {
  Medicare: {
    label: "Medicare",
    className: "sector-medicare border",
    dot: "bg-[hsl(217_91%_68%)]",
  },
  Medicaid: {
    label: "Medicaid",
    className: "sector-medicaid border",
    dot: "bg-[hsl(158_64%_52%)]",
  },
  Commercial: {
    label: "Commercial",
    className: "sector-commercial border",
    dot: "bg-[hsl(270_67%_72%)]",
  },
};

interface SectorBadgeProps {
  sector: Sector;
  className?: string;
}

export function SectorBadge({ sector, className }: SectorBadgeProps) {
  const config = SECTOR_CONFIG[sector];
  return (
    <Badge className={cn(config.className, "font-semibold", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", config.dot)} />
      {config.label}
    </Badge>
  );
}
