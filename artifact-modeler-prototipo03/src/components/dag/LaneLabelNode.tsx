import { type NodeProps } from '@xyflow/react'
import { useProcessStore } from '@/state/store'
import type { DagNode, LaneKind } from './layout'
import { LANE_HEADER_WIDTH } from './layout'

type LaneLabelNodeType = Extract<DagNode, { type: 'laneLabel' }>

const LANE_LABEL: Record<LaneKind, string> = {
  origin: 'Origen',
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
}

const LANE_COLOR: Record<LaneKind, string> = {
  origin: 'text-sky-700 dark:text-sky-300 border-sky-500/40',
  bronze: 'text-amber-700 dark:text-amber-300 border-amber-500/40',
  silver: 'text-slate-600 dark:text-slate-300 border-slate-500/40',
  gold: 'text-yellow-700 dark:text-yellow-300 border-yellow-500/40',
}

function useLaneCount(lane: LaneKind): number {
  return useProcessStore((s) => {
    if (lane === 'origin') return s.process.origins.length
    return s.process.tables[lane].length
  })
}

export default function LaneLabelNode({ data }: NodeProps<LaneLabelNodeType>) {
  const { lane } = data
  const count = useLaneCount(lane)
  const noun = lane === 'origin' ? 'origen' : 'tabla'
  const nounPlural = lane === 'origin' ? 'orígenes' : 'tablas'
  return (
    <div
      className="pointer-events-none select-none"
      style={{ width: LANE_HEADER_WIDTH }}
    >
      <div
        className={`flex items-baseline justify-between border-b-2 pb-2 ${LANE_COLOR[lane]}`}
      >
        <span className="text-2xl font-bold uppercase tracking-widest">
          {LANE_LABEL[lane]}
        </span>
        <span className="text-xs font-normal opacity-70">
          {count} {count === 1 ? noun : nounPlural}
        </span>
      </div>
    </div>
  )
}
