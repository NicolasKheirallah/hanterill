import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  BUSES, RAIL_SEGMENTS, UNIT_BY_ID, WIRE_COLORS, formatUnitName,
  type BusMessage, type Unit,
} from '../graph'
import busesJson from '../data/buses.json'

const BUS_MESSAGES = busesJson as unknown as Record<string, BusMessage[]>

function WireSwatch({ code }: { code: string }) {
  if (!code || code === '-') return <>{code}</>
  const parts = code.split('/').map((s) => s.trim())
  if (!parts.every((p) => WIRE_COLORS[p])) return <span className="font-mono text-[12px]">{code}</span>
  return (
    <span className="wire">
      <span className="sw">
        {parts.map((p, i) => <i key={i} style={{ background: WIRE_COLORS[p] }} />)}
      </span>
      {code}
    </span>
  )
}

export default function BusDirectory({
  onPick,
}: {
  onPick: (id: string) => void
}) {
  const t = useTranslations('network')
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()

  const rows = useMemo(() => {
    return RAIL_SEGMENTS.map((seg) => {
      const msgs = BUS_MESSAGES[seg.id] ?? []
      const matchingMsgs = needle
        ? msgs.filter((m) => `${m.id} ${m.desc} ${m.extra} ${m.hex}`.toLowerCase().includes(needle))
        : msgs
      const segMatch = !needle || `${seg.name} ${BUSES[seg.bus].label} ${seg.busModules ?? ''}`.toLowerCase().includes(needle)
      if (!segMatch && matchingMsgs.length === 0) return null
      const members = seg.members
        .map((id) => UNIT_BY_ID.get(id))
        .filter((u): u is Unit => !!u)
      return { seg, members, msgs, matchingMsgs }
    }).filter((x): x is NonNullable<typeof x> => x !== null)
  }, [needle])

  const frameTotal = rows.reduce((sum, r) => sum + r.matchingMsgs.length, 0)

  return (
    <div className="nw-list-view">
      <div className="nw-idx-top">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('filterBusesPlaceholder')}
          aria-label={t('filterBusesPlaceholder')}
          className="nw-idx-input"
          type="search"
        />
        <span className="nw-idx-cnt">
          {rows.length} {t('railsLabel')} · {frameTotal} {t('framesLabel')}
        </span>
      </div>

      <div className="nw-buses-grid">
        {rows.map(({ seg, members, msgs }) => (
          <section key={seg.id} className="nw-bus-card" aria-label={seg.name}>
            <div className="nw-bus-card-hd">
              <h3>{seg.name}</h3>
              <button
                type="button"
                onClick={() => onPick(seg.id)}
                className="nw-dock-btn"
              >
                {t('inspectRail')}
              </button>
            </div>
            <div className="nw-bus-card-meta">
              <span>{BUSES[seg.bus].label}</span>
              {seg.speed && <span className="font-mono">{seg.speed}</span>}
              <span>{members.length} {t('dropsLabel')}</span>
              {seg.wireH && (
                <span className="inline-flex items-center gap-2">
                  H <WireSwatch code={seg.wireH} />
                  {seg.wireL && <> · L <WireSwatch code={seg.wireL} /></>}
                </span>
              )}
              {msgs.length > 0 && <span>{msgs.length} {t('decodedFrames')}</span>}
            </div>
            <div className="nw-bus-drops">
              {members.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onPick(u.id)}
                  className="nw-chip"
                >
                  <span className="font-mono text-[12px] text-(--ink-3)">{u.ref || '–'}</span>
                  <span>{formatUnitName(u.name)}</span>
                </button>
              ))}
            </div>
          </section>
        ))}

        {rows.length === 0 && (
          <p role="status" className="text-[14px] text-(--ink-3)">
            {t('noBusesMatch', { query: q })}
          </p>
        )}
      </div>
    </div>
  )
}
