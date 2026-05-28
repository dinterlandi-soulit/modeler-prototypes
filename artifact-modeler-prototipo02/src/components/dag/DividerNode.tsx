import { type NodeProps } from '@xyflow/react'
import type { DagNode } from './layout'

type DividerNodeType = Extract<DagNode, { type: 'divider' }>

export default function DividerNode({ data }: NodeProps<DividerNodeType>) {
  return (
    <div
      className="pointer-events-none select-none bg-muted-foreground/35 dark:bg-muted-foreground/45"
      style={{ width: 2, height: data.height }}
    />
  )
}
