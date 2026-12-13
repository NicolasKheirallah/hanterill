import { memo } from 'react'
import { useTranslations } from 'next-intl'
import { BaseEdge, EdgeLabelRenderer, type EdgeProps } from '@xyflow/react'
import { BUSES, SEGMENT_BY_ID, busStroke, type EdgeData } from '../graph'

function edgeStyle(data: EdgeData, selected?: boolean) {
  const mode = data.colorMode ?? 'mono'
  const bus = BUSES[data.bus]
  const hot = !!(data.hot || selected)
  const stroke = busStroke(data.bus, mode, hot)
  const dash = data.inferred ? '4 3' : bus.dash
  return {
    stroke,
    strokeWidth: hot ? Math.max(2.2, bus.width + 0.6) : bus.width,
    opacity: data.faded ? 0.06 : hot ? 1 : data.hovered ? 0.95 : 0.55,
    strokeDasharray: dash,
    transition: 'opacity 180ms cubic-bezier(.2,.7,.2,1)',
  } as const
}

function EdgeTip({ x, y, data }: { x: number; y: number; data: EdgeData }) {
  const t = useTranslations('network')
  const mode = data.colorMode ?? 'mono'
  const color = busStroke(data.bus, mode)
  const seg = data.segment ? SEGMENT_BY_ID.get(data.segment) : null
  return (
    <EdgeLabelRenderer>
      <div
        className="edge-tip nodrag nopan"
        style={{ transform: `translate(-50%,-115%) translate(${x}px,${y}px)` }}
      >
        <div className="row">
          <i style={{ background: color }} />
          <span className="bname">{BUSES[data.bus].label}</span>
          {seg && <span className="seg">{seg.name}</span>}
        </div>
        {data.label && !seg && <div className="lbl">{data.label}</div>}
        {data.nets.length > 0 && (
          <div className="nets">{data.nets.slice(0, 5).join(' · ')}{data.nets.length > 5 ? ' …' : ''}</div>
        )}
        {(data.pins?.length ?? 0) > 0 && (
          <div className="nets">{t('pinsPrefix')}: {data.pins!.slice(0, 8).join(', ')}{data.pins!.length > 8 ? ' …' : ''}</div>
        )}
        {data.inferred && <div className="inf">{t('inferredEdge')}</div>}
      </div>
    </EdgeLabelRenderer>
  )
}

type Props = EdgeProps & { data?: EdgeData }

export const TapEdge = memo(function TapEdge({ id, selected, data }: Props) {
  if (!data?.path) return null
  const x = (data.tipX as number) ?? 0
  const y = (data.tipY as number) ?? 0
  const style = edgeStyle(data, selected)
  return (
    <>
      <BaseEdge id={id} path={data.path} style={style} />
      {data.dot && (
        <rect
          x={data.dot[0] - 2.5}
          y={data.dot[1] - 2.5}
          width={5}
          height={5}
          fill={style.stroke}
          opacity={style.opacity}
          style={{ pointerEvents: 'none' }}
        />
      )}
      {data.hovered && <EdgeTip x={x} y={y} data={data} />}
    </>
  )
})
