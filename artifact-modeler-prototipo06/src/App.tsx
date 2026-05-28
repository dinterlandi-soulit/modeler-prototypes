import { useEffect } from 'react';
import { useProcessStore } from '@/store/process';
import { useUiStore } from '@/store/ui';
import { Welcome } from '@/components/Welcome';
import { Workspace } from '@/components/Workspace';

export default function App() {
  const proc = useProcessStore((s) => s.proc);
  const theme = useUiStore((s) => s.theme);

  // Hidrata el tema al montar (en caso de SSR/CSR mismatch tras refresh duro).
  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  return proc ? <Workspace /> : <Welcome />;
}
