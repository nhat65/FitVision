import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandProps {
  href?: string;
  className?: string;
  size?: "sm" | "md";
}

export function Brand({ href = "/", className, size = "md" }: BrandProps) {
  const isSmall = size === "sm";

  return (
    <Link
      href={href}
      className={cn("group flex items-center gap-2.5", className)}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-xl bg-gradient-to-br from-[#f2c95c] to-[#b07d12] text-primary-foreground shadow-glow transition-transform duration-300 group-hover:scale-105",
          isSmall ? "h-9 w-9" : "h-10 w-10",
        )}
      >
        <Dumbbell
          className={isSmall ? "h-4 w-4" : "h-5 w-5"}
          aria-hidden="true"
        />
      </span>
      <span
        className={cn(
          "font-display font-bold uppercase tracking-wide",
          isSmall ? "text-lg" : "text-xl",
        )}
      >
        FitVision
        <span className="ml-1 rounded bg-primary/15 px-1.5 py-0.5 align-middle text-[0.6rem] font-semibold tracking-[0.18em] text-primary-strong">
          AI
        </span>
      </span>
    </Link>
  );
}
