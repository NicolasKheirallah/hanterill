import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useReducedMotionSafe } from '@/lib/use-motion-prefs'
import {
  X, ArrowLeft, Route, ChevronDown, ChevronRight, Crosshair,
} from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { Choice } from '@/components/ui/Choice'
import {
  BUSES, RAIL_SEGMENTS, RAW_EDGES, UNIT_BY_ID, UNITS, WIRE_COLORS,
  busStroke, formatUnitName, shortestPath,
  type Bus, type BusMessage, type ColorMode, type ModuleDetail, type PinRow, type Segment, type Unit,
} from '../graph'
import modulesJson from '../data/modules.json'
import busesJson from '../data/buses.json'

const MODULES = modulesJson as unknown as Record<string, ModuleDetail>
const BUS_MESSAGES = busesJson as unknown as Record<string, BusMessage[]>
const REF_TO_UNIT = new Map(UNITS.filter((u) => u.ref).map((u) => [u.ref, u]))
const GATEWAY_ID = UNITS.find((u) => /\bCEM\b/i.test(u.name) || u.id === 'cem')?.id ?? null
const QUICK_UNIT_IDS = ['cem', 'vcu1', 'becm', 'ihu', 'obc', 'u-4-184']

export type DrawerSel =
  | { kind: 'unit'; unit: Unit }
  | { kind: 'segment'; segment: Segment }

function WireSwatch({ code }: { code: string }) {
  if (!code || code === '-') return <span className="text-(--ink-3)">{code || '–'}</span>
  const parts = code.split('/').map((s) => s.trim())
  if (!parts.every((p) => WIRE_COLORS[p])) return <span className="font-mono text-[11.5px] text-(--ink-3)">{code}</span>
  return (
    <span className="wire">
      <span className="sw">
        {parts.map((p, i) => <i key={i} style={{ background: WIRE_COLORS[p] }} />)}
      </span>
      {code}
    </span>
  )
}

function PinTable({
  pins, initialFilter, focusText, onRowClick, onNetClick,
}: {
  pins: PinRow[]
  initialFilter?: string
  focusText?: string | null
  onRowClick: (targetUnitId: string | null) => void
  onNetClick: (net: string) => void
}) {
  const t = useTranslations('network')
  const [q, setQ] = useState(initialFilter ?? '')
  const bodyRef = useRef<HTMLTableSectionElement>(null)
  const reduce = useReducedMotionSafe()

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initialFilter !== undefined) setQ(initialFilter)
  }, [initialFilter])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return pins
    return pins.filter((p) => !p.sep && !p.section &&
      `${p.target} ${p.net} ${p.pin} ${p.note} ${p.color}`.toLowerCase().includes(needle))
  }, [pins, q])

  /* edge-click cross-reference: scroll to + flash the matching rows */
  useEffect(() => {
    if (!focusText || !bodyRef.current) return
    const needle = focusText.toLowerCase()
    const trs = [...bodyRef.current.querySelectorAll('tr[data-text]')]
    const hits = trs.filter((tr) => (tr.getAttribute('data-text') ?? '').includes(needle))
    if (!hits.length) return
    hits[0].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    for (const h of hits) {
      h.classList.add('flash')
      setTimeout(() => h.classList.remove('flash'), 2400)
    }
  }, [focusText, reduce])

  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('filterPinsPlaceholder')}
        aria-label={t('filterPinsPlaceholder')}
        type="search"
        className="nw-idx-input w-full mb-2.5"
      />
      <table className="pins">
        <thead>
          <tr>
            <th>{t('colTarget')}</th>
            <th>{t('colNet')}</th>
            <th>{t('colPin')}</th>
            <th>{t('colWire')}</th>
          </tr>
        </thead>
        <tbody ref={bodyRef}>
          {rows.map((p, i) => {
            if (p.sep) return q ? null : <tr key={i}><td colSpan={4} style={{ height: 4, padding: 0, border: 0 }} /></tr>
            if (p.section) return q ? null : <tr key={i} className="sec"><td colSpan={4}>{p.section}</td></tr>
            const tref = (p.target?.match(/^\d+\/\d+/) || [''])[0]
            const targetUnit = tref ? REF_TO_UNIT.get(tref) ?? null : null
            return (
              <tr
                key={i}
                className={targetUnit ? 'clickable' : undefined}
                data-text={`${p.target} ${p.net} ${p.note}`.toLowerCase()}
                title={targetUnit ? t('highlightPartnerTitle') : undefined}
                onClick={() => onRowClick(targetUnit?.id ?? null)}
              >
                <td>
                  <div>{p.target || '–'}</div>
                  {p.note && <div className="text-[11.5px] text-(--ink-3) mt-0.5">{p.note}</div>}
                </td>
                <td className="mut">
                  {p.net ? (
                    <button
                      type="button"
                      className="netlink"
                      title={t('traceNetTitle', { net: p.net })}
                      onClick={(ev) => { ev.stopPropagation(); onNetClick(p.net!) }}
                    >
                      {p.net}
                    </button>
                  ) : '–'}
                </td>
                <td className="pin">{p.pin || '–'}</td>
                <td><WireSwatch code={p.color ?? ''} /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function UnitBody({
  unit, colorMode, pinFilterInit, pinFocus, onSelect, onPinHighlight, onNetClick,
}: {
  unit: Unit
  colorMode: ColorMode
  pinFilterInit?: string
  pinFocus?: string | null
  onSelect: (id: string) => void
  onPinHighlight: (unitId: string | null) => void
  onNetClick: (net: string) => void
}) {
  const t = useTranslations('network')
  const [tab, setTab] = useState<'pins' | 'links' | 'mix'>('pins')
  const detail = unit.hasDetail ? MODULES[unit.id] : null
  const pinCount = detail ? detail.pins.filter((p) => !p.sep && !p.section).length : 0

  const links = useMemo(() => RAW_EDGES
    .filter((e) => e.source === unit.id || e.target === unit.id)
    .map((e) => {
      const other = UNIT_BY_ID.get(e.source === unit.id ? e.target : e.source)
      return other ? { other, bus: e.bus as Bus, inferred: e.inferred } : null
    })
    .filter((x): x is NonNullable<typeof x> => !!x), [unit])

  const busMix = useMemo(() => {
    const m = new Map<Bus, number>()
    for (const l of links) m.set(l.bus, (m.get(l.bus) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [links])

  /* Unified speed-weighted Dijkstra gateway path (matches canvas trace) */
  const gwPath = useMemo(() => {
    if (!GATEWAY_ID || unit.id === GATEWAY_ID) return []
    const res = shortestPath(GATEWAY_ID, unit.id)
    if (!res) return []
    return res.unitOrder.map((id) => UNIT_BY_ID.get(id)).filter((u): u is Unit => !!u)
  }, [unit.id])

  const uniqueLinks = useMemo(
    () => [...new Map(links.map((l) => [l.other.id, l])).values()],
    [links],
  )

  return (
    <>
      {gwPath.length > 1 && (
        <div className="nw-sec">
          <div className="nw-sec-t">
            <span>{t('gatewayPath')}</span>
            <span>{gwPath.length - 1} {gwPath.length - 1 === 1 ? t('hopSingular') : t('hopPlural')}</span>
          </div>
          <div className="nw-hops">
            {gwPath.map((hop, idx) => (
              <span key={hop.id} className="inline-flex items-center gap-1.5">
                {idx > 0 && <span className="text-(--ink-3) text-[12px]" aria-hidden="true">→</span>}
                <button
                  type="button"
                  onClick={() => onSelect(hop.id)}
                  className={`nw-hop${hop.id === unit.id ? ' end' : ''}`}
                >
                  {hop.id === unit.id && <i aria-hidden="true" />}
                  <span>{hop.ref || hop.id.toUpperCase()}</span>
                </button>
              </span>
            ))}
          </div>
          <div className="mt-2.5">
            <Link href="/docs/ecu-reference" className="text-[12.5px] font-medium text-(--ink) underline underline-offset-4">
              {t('openEcuDocs')} →
            </Link>
          </div>
        </div>
      )}

      <div className="nw-sec">
        <ul className="nw-kv">
          <li>
            <span className="k">{t('kvReference')}</span>
            <span className="v font-mono">{unit.ref || '–'}</span>
          </li>
          <li>
            <span className="k">{t('kvLinks')}</span>
            <span className="v">{links.length} {t('connectionsLabel')}</span>
          </li>
          {detail?.partNumber && (
            <li>
              <span className="k">{t('kvPartNumber')}</span>
              <span className="v font-mono">{detail.partNumber}</span>
            </li>
          )}
          {detail?.location && (
            <li>
              <span className="k">{t('kvLocation')}</span>
              <span className="v">{detail.location.replace(/-$/, '')}</span>
            </li>
          )}
        </ul>
      </div>

      <Choice
        kind="toggle"
        value={tab}
        onChange={setTab}
        label={t('inspectorTabsAria')}
        className="nw-choice-dock"
        options={[
          { id: 'pins', label: `${t('tabPinout')} (${pinCount})` },
          { id: 'links', label: `${t('tabConnected')} (${uniqueLinks.length})` },
          { id: 'mix', label: t('tabBusMix') },
        ]}
      />

      {tab === 'pins' && (
        detail ? (
          <PinTable
            pins={detail.pins}
            initialFilter={pinFilterInit}
            focusText={pinFocus}
            onRowClick={onPinHighlight}
            onNetClick={onNetClick}
          />
        ) : (
          <div className="border-l-2 border-(--ink-3) bg-(--surface-2) p-3.5 text-[13px] leading-relaxed text-(--ink-3)">
            <div className="text-[12.5px] font-medium text-(--ink) mb-1">{t('inferredHeading')}</div>
            {t('inferredBody')}
          </div>
        )
      )}

      {tab === 'links' && (
        <div className="nw-bus-drops">
          {uniqueLinks.map((l) => (
            <button
              key={l.other.id}
              type="button"
              onClick={() => onSelect(l.other.id)}
              className="nw-chip"
            >
              <span className="font-mono text-[12px] text-(--ink-3)">{l.other.ref || '–'}</span>
              <span>{formatUnitName(l.other.name)}</span>
              <span className="text-[11.5px] text-(--ink-3)">{BUSES[l.bus].label}</span>
            </button>
          ))}
        </div>
      )}

      {tab === 'mix' && busMix.length > 0 && (
        <div>
          <div className="flex h-2 w-full overflow-hidden border border-(--line-strong) gap-[1px] bg-(--line)">
            {busMix.map(([bus, n]) => (
              <div
                key={bus}
                title={`${BUSES[bus].label}: ${n}`}
                style={{ width: `${(n / links.length) * 100}%`, background: busStroke(bus, colorMode) }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
            {busMix.map(([bus, n]) => (
              <span key={bus} className="inline-flex items-center gap-1.5 text-[12.5px] text-(--ink-3)">
                <i className="size-2 inline-block" style={{ background: busStroke(bus, colorMode) }} />
                {BUSES[bus].label} · {n}
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

function MessageTable({ messages }: { messages: BusMessage[] }) {
  const t = useTranslations('network')
  const [open, setOpen] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return messages
    return messages.filter((m) => `${m.id} ${m.desc} ${m.extra} ${m.hex}`.toLowerCase().includes(needle))
  }, [messages, q])

  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('filterMessagesPlaceholder')}
        aria-label={t('filterMessagesPlaceholder')}
        type="search"
        className="nw-idx-input w-full mb-2.5"
      />
      <table className="pins">
        <thead>
          <tr>
            <th style={{ width: 68 }}>ID</th>
            <th style={{ width: 30 }}>Len</th>
            <th>{t('colDescription')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => {
            const expandable = !!m.detail
            const isOpen = open === m.id
            return (
              <MsgRow
                key={m.id}
                m={m}
                open={isOpen}
                expandable={expandable}
                onToggle={() => setOpen(isOpen ? null : m.id)}
              />
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function MsgRow({
  m, open, expandable, onToggle,
}: {
  m: BusMessage
  open: boolean
  expandable: boolean
  onToggle: () => void
}) {
  return (
    <>
      <tr className={expandable ? 'clickable' : undefined} onClick={expandable ? onToggle : undefined}>
        <td className="pin">
          <span className="inline-flex items-center gap-1">
            {expandable && (open ? <ChevronDown size={11} /> : <ChevronRight size={11} />)}
            <span>{m.id}</span>
          </span>
        </td>
        <td className="pin">{m.len}</td>
        <td className="mut">
          {m.desc || m.extra || '–'}
          {m.desc && m.extra ? <span className="ml-1.5 text-[11px]">({m.extra})</span> : null}
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={3} style={{ padding: '8px 0 12px' }}>
            <div className="text-[11.5px] text-(--ink-3) mb-1.5 font-mono">{m.hex}</div>
            <pre className="msg-detail">{m.detail}</pre>
          </td>
        </tr>
      )}
    </>
  )
}

function SegmentBody({ segment, onSelect }: { segment: Segment; onSelect: (id: string) => void }) {
  const t = useTranslations('network')
  const members = segment.members
    .map((id) => UNIT_BY_ID.get(id))
    .filter((u): u is Unit => !!u)
  const messages = BUS_MESSAGES[segment.id]

  return (
    <>
      <div className="nw-sec">
        <div className="nw-sec-t"><span>{t('busSpec')}</span></div>
        <ul className="nw-kv">
          <li>
            <span className="k">{t('kvProtocol')}</span>
            <span className="v">{BUSES[segment.bus].label}</span>
          </li>
          <li>
            <span className="k">{t('kvDrops')}</span>
            <span className="v">{members.length} {t('unitsLabel')}</span>
          </li>
          {segment.speed && (
            <li>
              <span className="k">{t('kvSpeed')}</span>
              <span className="v font-mono">{segment.speed}</span>
            </li>
          )}
          {segment.wireH && (
            <li>
              <span className="k">{t('kvWires')}</span>
              <span className="v inline-flex items-center gap-2">
                H <WireSwatch code={segment.wireH} />
                {segment.wireL && <> · L <WireSwatch code={segment.wireL} /></>}
              </span>
            </li>
          )}
          {messages && (
            <li>
              <span className="k">{t('kvFrames')}</span>
              <span className="v">{messages.length}</span>
            </li>
          )}
        </ul>
      </div>

      {members.length > 0 && (
        <div className="nw-sec">
          <div className="nw-sec-t">
            <span>{t('connectedUnits')}</span>
            <span>{members.length}</span>
          </div>
          <div className="nw-bus-drops">
            {members.map((u) => (
              <button key={u.id} type="button" onClick={() => onSelect(u.id)} className="nw-chip">
                <span className="font-mono text-[12px] text-(--ink-3)">{u.ref || '–'}</span>
                <span>{formatUnitName(u.name)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {messages && (
        <div className="nw-sec">
          <div className="nw-sec-t">
            <span>{t('messageDb')}</span>
            <span>{messages.length} {t('framesLabel')}</span>
          </div>
          <MessageTable messages={messages} />
        </div>
      )}
    </>
  )
}

export default function DetailDrawer({
  sel, colorMode, onClose, onSelect, onCenter, onBack, canBack, onTrace,
  pinFilterInit, pinFocus, onPinHighlight, onNetClick,
}: {
  sel: DrawerSel | null
  colorMode: ColorMode
  onClose: () => void
  onSelect: (id: string) => void
  onCenter?: (id: string) => void
  onBack: () => void
  canBack: boolean
  onTrace: (fromId: string) => void
  pinFilterInit?: string
  pinFocus?: string | null
  onPinHighlight: (unitId: string | null) => void
  onNetClick: (net: string) => void
}) {
  const t = useTranslations('network')
  const quickUnits = useMemo(
    () => QUICK_UNIT_IDS.map((id) => UNIT_BY_ID.get(id)).filter((u): u is Unit => !!u),
    [],
  )

  if (!sel) {
    return (
      <aside className="nw-dock" role="region" aria-label={t('inspectorTitle')}>
        <div className="nw-dock-hd">
          <div className="nw-dock-top">
            <div className="nw-dock-eye">{t('inspectorTitle')}</div>
          </div>
          <div className="nw-dock-title">{t('architectureTitle')}</div>
        </div>
        <div className="nw-dock-body">
          <div className="nw-sec">
            <p className="text-[13px] leading-relaxed text-(--ink-3)">
              {t('inspectorEmpty')}
            </p>
          </div>
          <div className="nw-sec">
            <div className="nw-sec-t">
              <span>{t('keyUnits')}</span>
              <span>{UNITS.length}</span>
            </div>
            <ul className="nw-quick">
              {quickUnits.map((u) => (
                <li key={u.id}>
                  <button type="button" onClick={() => onSelect(u.id)}>
                    <span className="font-mono text-[12.5px] text-(--ink-3)">{u.ref || '–'}</span>
                    <span>{formatUnitName(u.name)}</span>
                    <span className="text-(--ink-3)" aria-hidden="true">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="nw-sec">
            <div className="nw-sec-t">
              <span>{t('primaryRails')}</span>
              <span>{RAIL_SEGMENTS.length}</span>
            </div>
            <ul className="nw-quick">
              {RAIL_SEGMENTS.slice(0, 5).map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => onSelect(s.id)}>
                    <span className="font-mono text-[12px] text-(--ink-3)">{BUSES[s.bus].label}</span>
                    <span>{s.name}</span>
                    <span className="text-(--ink-3)" aria-hidden="true">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    )
  }

  const title = sel.kind === 'unit'
    ? formatUnitName(sel.unit.hasDetail ? MODULES[sel.unit.id].title.replace(/^\d+\/\d+\s*/, '') : sel.unit.name)
    : sel.segment.name
  const domainLabel = sel.kind === 'unit' ? t(`dom_${sel.unit.domain}`) : ''
  const eyebrow = sel.kind === 'unit'
    ? (sel.unit.ref ? `${sel.unit.ref} · ${domainLabel}` : domainLabel)
    : `${BUSES[sel.segment.bus].label} · ${t('busRailLabel')}`

  return (
    <aside
      className="nw-dock"
      role="region"
      aria-label={`${eyebrow}: ${title}`}
    >
      <div className="nw-dock-hd">
        <div className="nw-dock-top">
          {canBack && (
            <button type="button" onClick={onBack} aria-label={t('back')} className="nw-sq" style={{ width: 36, height: 36 }}>
              <ArrowLeft size={14} />
            </button>
          )}
          <div className="nw-dock-eye">
            {sel.kind === 'unit' && sel.unit.ref && (
              <span className="font-mono text-(--ink)">{sel.unit.ref}</span>
            )}
            <span className="truncate">
              {sel.kind === 'unit' ? domainLabel : `${BUSES[sel.segment.bus].label} · ${t('busRailLabel')}`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="nw-sq"
            style={{ width: 36, height: 36 }}
            aria-label={t('close')}
          >
            <X size={15} />
          </button>
        </div>

        <div className="nw-dock-title">{title}</div>

        {sel.kind === 'unit' && (
          <div className="nw-dock-acts">
            <button type="button" onClick={() => onTrace(sel.unit.id)} className="nw-dock-btn">
              <Route size={13} /> {t('tracePath')}
            </button>
            {onCenter && (
              <button type="button" onClick={() => onCenter(sel.unit.id)} className="nw-dock-btn">
                <Crosshair size={13} /> {t('centerUnit')}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="nw-dock-body">
        {sel.kind === 'unit' ? (
          <UnitBody
            key={sel.unit.id}
            unit={sel.unit}
            colorMode={colorMode}
            pinFilterInit={pinFilterInit}
            pinFocus={pinFocus}
            onSelect={onSelect}
            onPinHighlight={onPinHighlight}
            onNetClick={onNetClick}
          />
        ) : (
          <SegmentBody key={sel.segment.id} segment={sel.segment} onSelect={onSelect} />
        )}
      </div>
    </aside>
  )
}
