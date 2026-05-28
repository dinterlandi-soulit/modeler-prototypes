import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  mono?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, mono, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "flex h-9 w-full rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm",
        "placeholder:text-muted-foreground/70",
        "focus:border-ink/60 focus:outline-none focus:ring-0",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted/40",
        "transition-colors",
        mono && "mono",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";
