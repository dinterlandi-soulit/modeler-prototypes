import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-2xs font-medium uppercase tracking-label",
  {
    variants: {
      variant: {
        neutral: "border-line-strong bg-paper text-muted-foreground",
        ink: "border-ink/15 bg-ink/5 text-ink",
        bronze: "border-bronze/15 bg-bronze-soft text-bronze",
        silver: "border-silver/20 bg-silver-soft text-silver",
        gold: "border-gold/20 bg-gold-soft text-gold",
        outline: "border-line-strong bg-transparent text-muted-foreground",
        danger: "border-danger/20 bg-danger/10 text-danger",
      },
    },
    defaultVariants: { variant: "neutral" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
