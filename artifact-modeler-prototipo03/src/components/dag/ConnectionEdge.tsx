import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react'
import { ArrowRightLeft } from 'lucide-react'
import { useProcessStore } from '@/state/store'

export type ConnectionEdgeData = {
  connectionId: number
  mappingsCount: number
}

/**
 * Edge custom para conexiones del DAG.
 *
 * - Renderiza un BaseEdge bezier con `interactionWidth` ampliado para que sea
 *   fácil de clickear/hoverar (hover styling en index.css).
 * - Muestra un badge chico con icono de mapping y la cantidad de mappings,
 *   posicionado al 80% del camino, cerca del nodo destino.
 * - Click sobre el badge selecciona la conexión (abre ConnectionModal).
 *   Click sobre la línea también lo hace, vía onEdgeClick del canvas.
 */
export default function ConnectionEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  style,
}: EdgeProps & { data?: ConnectionEdgeData }) {
  const selectConnection = useProcessStore((s) => s.selectConnection)

  const [path] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })

  // Posición del badge: 80% del recorrido entre source y target (línea recta —
  // aproximación suficiente para curvas bezier cortas en layout LR).
  const t = 0.8
  const iconX = sourceX + (targetX - sourceX) * t
  const iconY = sourceY + (targetY - sourceY) * t

  const mappingsCount = data?.mappingsCount ?? 0
  const connectionId = data?.connectionId
  const isEmpty = mappingsCount === 0

  const tooltip = isEmpty
    ? 'Conexión sin mappings — click para definir'
    : `${mappingsCount} ${mappingsCount === 1 ? 'mapping' : 'mappings'} — click para editar`

  return (
    <>
      <BaseEdge id={id} path={path} style={style} interactionWidth={20} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${iconX}px, ${iconY}px)`,
            pointerEvents: 'all',
          }}
          onClick={(e) => {
            e.stopPropagation()
            if (typeof connectionId === 'number') selectConnection(connectionId)
          }}
          title={tooltip}
          className={`flex cursor-pointer items-center gap-0.5 rounded-full border bg-background/95 px-1.5 py-0.5 text-[10px] font-medium leading-none shadow-sm transition hover:border-foreground/60 hover:bg-background ${
            isEmpty
              ? 'border-dashed text-muted-foreground/70'
              : 'text-foreground'
          }`}
        >
          <ArrowRightLeft className="h-2.5 w-2.5 text-muted-foreground" />
          {isEmpty ? null : <span>{mappingsCount}</span>}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}
