import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  BUSES, DOMAINS, RAW_EDGES, UNITS, formatUnitName,
  type Domain, type Unit,
} from '../graph'

/* Peripheral units render last, after the nine functional domains. */
const GROUP_ORDER: Domain[] = [
  ...(Object.keys(DOMAINS) as Domain[]).filter((d) => d !== 'peripheral'),
  'peripheral',
]

const UNIT_EDGE_SUMMARY = new Map<string, { count: number; buses: string }>()
for (const u of UNITS) {
  const edges = RAW_EDGES.filter((e) => e.source === u.id || e.target === u.id)
  const buses = [...new Set(edges.map((e) => BUSES[e.bus].label))].slice(0, 3).join(' · ')
  UNIT_EDGE_SUMMARY.set(u.id, { count: edges.length, buses })
}

function matches(u: Unit, needle: string, domainLabel: string) {
  if (!needle) return true
  return `${u.ref} ${u.name} ${DOMAINS[u.domain]} ${domainLabel}`.toLowerCase().includes(needle)
}

/**
 * Searchable, domain-grouped index of all 170 units. First-class workbench
 * view on desktop and the default view on narrow screens (<=880 px).
 */
export default function ModuleList({
  selectedId,
  onPick,
}: {
  selectedId: string | null
  onPick: (id: string) => void
}) {
  const t = useTranslations('network')
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()

  const groups = useMemo(
    () =>
      GROUP_ORDER.map((domain) => {
        const label = t(`dom_${domain}`)
        return {
          domain,
          label,
          units: UNITS.filter((u) => u.domain === domain && matches(u, needle, label)),
        }
      }).filter((g) => g.units.length > 0),
    [needle, t],
  )

  const total = groups.reduce((sum, g) => sum + g.units.length, 0)

  return (
    <div className="nw-list-view">
      <div className="nw-idx-top">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('filterUnitsPlaceholder', { count: UNITS.length })}
          aria-label={t('filterUnitsAria')}
          className="nw-idx-input"
          type="search"
        />
        <span className="nw-idx-cnt">
          {total} {t('unitsLabel')}
        </span>
      </div>

      {groups.map((g) => (
        <section key={g.domain} className="nw-idx-group" aria-label={g.label}>
          <div className="nw-idx-ghd">
            <h2>{g.label}</h2>
            <span>{g.units.length}</span>
          </div>
          <table className="nw-idx-tbl">
            <tbody>
              {g.units.map((u) => {
                const info = UNIT_EDGE_SUMMARY.get(u.id)
                return (
                  <tr key={u.id}>
                    <td style={{ padding: 0 }}>
                      <button
                        type="button"
                        onClick={() => onPick(u.id)}
                        aria-pressed={selectedId === u.id}
                        className="nw-idx-row"
                      >
                        <span className="ref">{u.ref || '–'}</span>
                        <span className={u.peripheral ? 'text-(--ink-3)' : 'text-(--ink)'}>
                          {formatUnitName(u.name)}
                        </span>
                        <span className="buses">{info?.buses}</span>
                        <span className="num">
                          {info?.count ?? 0} {t('linksLabel')}
                        </span>
                        <span className="text-right">
                          {u.hasDetail ? (
                            <i title={t('documentedPinout')} className="nw-dot-sq" />
                          ) : null}
                        </span>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      ))}

      {groups.length === 0 ? (
        <p role="status" className="px-5 py-10 text-center text-[14px] text-(--ink-3)">
          {t('noUnitsMatch', { query: q })}
        </p>
      ) : null}
    </div>
  )
}
