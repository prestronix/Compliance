// components/ImpactBadge.tsx
// Colour-coded badge for the five engagement impact areas.
import { Badge } from "@/components/ui/badge";
import type { EngagementImpact } from "@/types/alert";
import { cn } from "@/lib/utils";
import {
  Radio,
  Star,
  RefreshCw,
  Heart,
  ClipboardList,
} from "lucide-react";

const IMPACT_CONFIG: Record<
  EngagementImpact,
  { label: string; className: string; Icon: React.ElementType }
> = {
  "Omnichannel Compliance": {
    label: "Omnichannel",
    className: "impact-omnichannel border",
    Icon: Radio,
  },
  "Quality & Star Ratings": {
    label: "Star Ratings",
    className: "impact-star border",
    Icon: Star,
  },
  "Medicaid Redeterminations": {
    label: "Redeterminations",
    className: "impact-redeterminations border",
    Icon: RefreshCw,
  },
  SDoH: {
    label: "SDoH",
    className: "impact-sdoh border",
    Icon: Heart,
  },
  "Health Risk Assessments": {
    label: "HRA",
    className: "impact-hra border",
    Icon: ClipboardList,
  },
};

interface ImpactBadgeProps {
  impact: EngagementImpact;
  className?: string;
}

export function ImpactBadge({ impact, className }: ImpactBadgeProps) {
  const config = IMPACT_CONFIG[impact];
  const { Icon } = config;
  return (
    <Badge className={cn(config.className, className)}>
      <Icon className="h-3 w-3 shrink-0" />
      {config.label}
    </Badge>
  );
}
