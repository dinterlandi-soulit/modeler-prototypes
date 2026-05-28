import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useProcessStore } from '@/state/store'
import type { Connection } from '@/types/process'
import { MappingDetail } from './MappingDetail'
import { MappingsList } from './MappingsList'

export function MappingsTab({ connection }: { connection: Connection }) {
  const addMapping = useProcessStore((s) => s.addMapping)
  const removeMapping = useProcessStore((s) => s.removeMapping)
  const insertMapping = useProcessStore((s) => s.insertMapping)

  const [selectedId, setSelectedId] = useState<number | null>(
    connection.mappings[0]?.id ?? null,
  )

  // Si el selectedId desaparece (borrado), caer al primero disponible.
  useEffect(() => {
    if (
      selectedId !== null &&
      !connection.mappings.find((m) => m.id === selectedId)
    ) {
      setSelectedId(connection.mappings[0]?.id ?? null)
    }
  }, [connection.mappings, selectedId])

  const handleAdd = () => {
    const newId = addMapping(connection.id)
    if (newId !== null) setSelectedId(newId)
  }

  const handleRemove = (mappingId: number) => {
    const idx = connection.mappings.findIndex((m) => m.id === mappingId)
    if (idx === -1) return
    const snapshot = connection.mappings[idx]!
    removeMapping(connection.id, mappingId)
    toast(`Mapping #${mappingId} borrado`, {
      action: {
        label: 'Deshacer',
        onClick: () => {
          insertMapping(connection.id, snapshot, idx)
          setSelectedId(mappingId)
        },
      },
      duration: 6000,
    })
  }

  const selectedMapping =
    connection.mappings.find((m) => m.id === selectedId) ?? null

  return (
    <div className="grid h-full min-h-0 grid-cols-[260px_1fr]">
      <MappingsList
        mappings={connection.mappings}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={handleAdd}
        onRemove={handleRemove}
      />
      <MappingDetail
        connectionId={connection.id}
        mapping={selectedMapping}
      />
    </div>
  )
}
