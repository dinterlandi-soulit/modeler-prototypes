import { type NodeProps } from '@xyflow/react'
import type { Layer } from '@/types/process'
import { useProcessStore } from '@/state/store'
import type { DagNode } from './layout'
import { LANE_HEADER_WIDTH } from './layout'

type LaneLabelNodeType = Extract<DagNode, { type: 'laneLabel' }>

const LAYER_LABEL: Record<Layer, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
}

const LAYER_COLOR: Record<Layer, string> = {
  bronze: 'text-amber-700 dark:text-amber-300 border-amber-500/40',
  silver: 'text-slate-600 dark:text-slate-300 border-slate-500/40',
  gold: 'text-yellow-700 dark:text-yellow-300 border-yellow-500/40',
}

export default function LaneLabelNode({ data }: NodeProps<LaneLabelNodeType>) {
  const { layer } = data
  const count = useProcessStore((s) => s.process.stages[layer].length)
  return (
    <div
      className="pointer-events-none select-none"
      style={{ width: LANE_HEADER_WIDTH }}
    >
      <div
        className={`flex items-baseline justify-between border-b-2 pb-2 ${LAYER_COLOR[layer]}`}
      >
        <span className="text-2xl font-bold uppercase tracking-widest">
          {LAYER_LABEL[layer]}
        </span>
        <span className="text-xs font-normal opacity-70">
          {count} {count === 1 ? 'step' : 'steps'}
        </span>
      </div>
    </div>
  )
}
