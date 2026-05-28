import { lazy, Suspense } from 'react'
import DagCanvas from '@/components/dag/DagCanvas'
import { AppHeader } from '@/components/process/AppHeader'
import { Toaster } from '@/components/ui/sonner'

const OriginModal = lazy(() => import('@/components/node/OriginModal'))
const TableModal = lazy(() => import('@/components/node/TableModal'))
const ConnectionModal = lazy(
  () => import('@/components/node/ConnectionModal'),
)

function App() {
  return (
    <div className="flex h-svh flex-col bg-background text-foreground">
      <AppHeader />
      <main className="flex-1">
        <DagCanvas />
      </main>
      <Suspense fallback={null}>
        <OriginModal />
        <TableModal />
        <ConnectionModal />
      </Suspense>
      <Toaster />
    </div>
  )
}

export default App
