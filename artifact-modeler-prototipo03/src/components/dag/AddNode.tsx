import { type NodeProps } from '@xyflow/react'
import { Plus } from 'lucide-react'
import { useProcessStore } from '@/state/store'
import type { DagNode, LaneKind } from './layout'
import { STEP_NODE_HEIGHT, STEP_NODE_WIDTH } from './layout'

type AddNodeType = Extract<DagNode, { type: 'addNode' }>

const LANE_LABEL: Record<LaneKind, string> = {
  origin: 'Origen',
  bronze: 'Tabla Bronze',
  silver: 'Tabla Silver',
  gold: 'Tabla Gold',
}

export default function AddNode({ data }: NodeProps<AddNodeType>) {
  const { lane } = data
  const addOrigin = useProcessStore((s) => s.addOrigin)
  const addTable = useProcessStore((s) => s.addTable)

  const handleClick = () => {
    if (lane === 'origin') {
      addOrigin()
    } else {
      addTable(lane)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      style={{ width: STEP_NODE_WIDTH, height: STEP_NODE_HEIGHT }}
      className="flex items-center justify-center gap-2 rounded-md border-2 border-dashed border-muted-foreground/30 bg-transparent text-sm text-muted-foreground transition hover:border-foreground/50 hover:bg-muted/40 hover:text-foreground"
    >
      <Plus className="h-4 w-4" />
      <span>{LANE_LABEL[lane]}</span>
    </button>
  )
}
