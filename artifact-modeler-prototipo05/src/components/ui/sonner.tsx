import { Toaster as SonnerToaster } from "sonner";
import { useTheme } from "@/lib/theme";

export function Toaster() {
  const { resolved } = useTheme();
  return (
    <SonnerToaster
      position="bottom-right"
      theme={resolved}
      toastOptions={{
        unstyled: false,
        classNames: {
          toast:
            "border border-line-strong bg-surface text-ink rounded-md shadow-[0_12px_36px_-12px_hsl(var(--ink)/0.22)]",
          title: "text-sm font-medium",
          description: "text-xs text-muted-foreground",
          actionButton: "bg-ink text-paper text-2xs uppercase tracking-label",
          cancelButton:
            "bg-muted text-ink text-2xs uppercase tracking-label",
        },
      }}
    />
  );
}
