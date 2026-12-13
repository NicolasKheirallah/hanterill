import { memo } from 'react'
import { useTranslations } from 'next-intl'
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import {
  BUSES, busStroke, formatUnitName,
  type ModuleNodeData, type RailNodeData, type ZoneNodeData,
} from '../graph'

export const ModuleNode = memo(function ModuleNode({ data }: NodeProps<Node<ModuleNodeData, 'module'>>) {
  const t = useTranslations('network')
  const displayName = formatUnitName(data.name)
  return (
    <div className={`module-node${data.peripheral ? ' is-periph' : ''}`} style={{ width: data.w, height: data.h }}>
      {!data.peripheral && (data.ref || data.cat === 'power' || data.hasDetail) && (
        <div className="mhead">
          <span className="nref">{data.ref}</span>
          <span className="mmarks">
            {data.cat === 'power' && <span className="hv-tag">HV</span>}
            {data.hasDetail && <span className="dot" title={t('documentedPinout')} />}
          </span>
        </div>
      )}
      <span className="nname">{data.peripheral ? `${data.ref ? `${data.ref} ` : ''}${displayName}` : displayName}</span>
      <Handle type="source" position={Position.Right} />
      <Handle type="target" position={Position.Left} />
    </div>
  )
})

export const ZoneNode = memo(function ZoneNode({ data }: NodeProps<Node<ZoneNodeData, 'zone'>>) {
  const t = useTranslations('network')
  const domainLabel = t(`dom_${data.domain}`)
  return (
    <div
      className={`zone-node ${data.collapsed ? 'collapsed' : ''}`}
      style={{ width: data.w, height: data.collapsed ? 48 : data.h }}
    >
      <div className="ztitle" title={data.collapsed ? t('expandDomain') : t('collapseDomain')}>
        {data.collapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
        <span className="zlabel">{domainLabel}</span>
        <span className="zcount">{data.unitCount}</span>
      </div>
      {data.collapsed && (
        <div className="zsummary">
          {data.unitCount} {t('unitsLabel')} · {data.linkCount} {t('linksLabel')}
        </div>
      )}
    </div>
  )
})

export const RailNode = memo(function RailNode({ data }: NodeProps<Node<RailNodeData, 'rail'>>) {
  const mode = data.colorMode ?? 'mono'
  const bus = BUSES[data.bus]
  const stroke = busStroke(data.bus, mode)
  return (
    <div className="rail-node" style={{ width: data.w }}>
      <span className="rlabel" style={{ color: mode === 'proto' || bus.isHV ? stroke : 'var(--ink)' }}>
        <span>{data.label}</span>
        <i className="rcount">{data.members.length}</i>
      </span>
      <svg className="rbar-svg" width={data.w} height="20" viewBox={`0 0 ${data.w} 20`} aria-hidden="true">
        <line
          className="rbar-line"
          x1="0" y1="10" x2={data.w} y2="10"
          stroke={stroke}
          strokeWidth={Math.max(2, bus.width)}
          strokeDasharray={bus.dash}
        />
      </svg>
      <Handle type="source" position={Position.Right} />
      <Handle type="target" position={Position.Left} />
    </div>
  )
})
