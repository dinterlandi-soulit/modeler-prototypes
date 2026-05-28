import { lazy, Suspense } from 'react'
import DagCanvas from '@/components/dag/DagCanvas'
import { AppHeader } from '@/components/process/AppHeader'
import { Toaster } from '@/components/ui/sonner'

const StepModal = lazy(() => import('@/components/step/StepModal'))

function App() {
  return (
    <div className="flex h-svh flex-col bg-background text-foreground">
      <AppHeader />
      <main className="flex-1">
        <DagCanvas />
      </main>
      <Suspense fallback={null}>
        <StepModal />
      </Suspense>
      <Toaster />
    </div>
  )
}

export default App
