import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AdminStatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: "default" | "gold" | "positive" | "warning";
  isLoading?: boolean;
}

const TONES: Record<
  NonNullable<AdminStatCardProps["tone"]>,
  { icon: string; ring: string }
> = {
  default: {
    icon: "bg-secondary text-foreground",
    ring: "ring-border/70",
  },
  gold: {
    icon: "bg-primary/15 text-primary-strong",
    ring: "ring-primary/25",
  },
  positive: {
    icon: "bg-emerald-500/12 text-emerald-700",
    ring: "ring-emerald-500/20",
  },
  warning: {
    icon: "bg-amber-500/15 text-amber-700",
    ring: "ring-amber-500/25",
  },
};

export function AdminStatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  isLoading,
}: AdminStatCardProps) {
  const palette = TONES[tone];

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          {isLoading ? (
            <div className="mt-2 h-8 w-20 animate-pulse rounded-md bg-muted" />
          ) : (
            <p className="mt-1.5 break-words text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {value}
            </p>
          )}
          {hint && !isLoading && (
            <p className="mt-1 text-xs leading-snug text-muted-foreground">{hint}</p>
          )}
        </div>
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1",
            palette.icon,
            palette.ring,
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </Card>
  );
}
