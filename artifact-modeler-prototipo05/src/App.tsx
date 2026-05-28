import { Toaster } from "@/components/ui/sonner";
import { TopBar } from "@/components/topbar";
import { EmptyState } from "@/components/empty-state";
import { ProcessWorkspace } from "@/components/process-workspace";
import { CommandPalette } from "@/components/command-palette";
import { useProcessStore } from "@/store/process-store";

export default function App() {
  const process = useProcessStore((s) => s.process);
  return (
    <div className="min-h-screen text-ink antialiased">
      <TopBar />
      {process ? <ProcessWorkspace /> : <EmptyState />}
      <CommandPalette />
      <Toaster />
    </div>
  );
}
