import { type NodeProps } from '@xyflow/react'
import { Plus } from 'lucide-react'
import { useProcessStore } from '@/state/store'
import type { DagNode } from './layout'
import { STEP_NODE_HEIGHT, STEP_NODE_WIDTH } from './layout'

type AddStepNodeType = Extract<DagNode, { type: 'addStep' }>

export default function AddStepNode({ data }: NodeProps<AddStepNodeType>) {
  const { layer } = data
  const addStep = useProcessStore((s) => s.addStep)

  return (
    <button
      type="button"
      onClick={() => addStep(layer)}
      style={{ width: STEP_NODE_WIDTH, height: STEP_NODE_HEIGHT }}
      className="flex items-center justify-center gap-2 rounded-md border-2 border-dashed border-muted-foreground/30 bg-transparent text-sm text-muted-foreground transition hover:border-foreground/50 hover:bg-muted/40 hover:text-foreground"
    >
      <Plus className="h-4 w-4" />
      <span>Step</span>
    </button>
  )
}
