import { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useTranslations } from 'next-intl'
import { Command } from 'cmdk'
import {
  BUSES, RAIL_SEGMENTS, UNITS, formatUnitName,
  type Domain, type ModuleDetail,
} from '../graph'
import modulesJson from '../data/modules.json'

const MODULES = modulesJson as unknown as Record<string, ModuleDetail>
const ORDER: Domain[] = ['core', 'drive', 'driver', 'media', 'adas', 'chassis', 'connect', 'power', 'body', 'peripheral']

interface PinItem {
  moduleId: string
  moduleName: string
  pin: string
  net: string
  target: string
  value: string
}

export default function CommandK({
  open, onOpenChange, onPick, onPickPin,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  onPick: (id: string) => void
  onPickPin: (moduleId: string, filter: string) => void
}) {
  const t = useTranslations('network')
  const pinItems = useMemo<PinItem[]>(() => {
    const items: PinItem[] = []
    for (const [id, m] of Object.entries(MODULES)) {
      const short = m.title.replace(/^\d+\/\d+\s*/, '').split(' ').slice(-1)[0]
      for (const p of m.pins) {
        if (p.sep || p.section || (!p.net && !p.pin)) continue
        items.push({
          moduleId: id,
          moduleName: short,
          pin: p.pin ?? '',
          net: p.net ?? '',
          target: p.target ?? '',
          value: `pin ${m.title} ${p.net} ${p.pin} ${p.target} ${p.color} ${p.note}`,
        })
      }
    }
    return items
  }, [])

  /* focus discipline mirrors the site palette: trap Tab inside the dialog,
     return focus to whatever opened it when it unmounts. The opener is
     captured during first render — by the mount effect the input's autoFocus
     has already stolen document.activeElement. */
  const prevActiveRef = useRef<HTMLElement | null>(null)
  if (prevActiveRef.current === null) prevActiveRef.current = document.activeElement as HTMLElement | null
  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialogRef.current) return
      const nodes = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'input, button, a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((n) => n.offsetParent !== null)
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prevActiveRef.current?.focus()
    }
  }, [])

  if (!open) return null

  return createPortal(
    <>
      <div cmdk-overlay="" className="cma-palette-overlay" onClick={() => onOpenChange(false)} />
      <div cmdk-dialog="" className="cma-palette" role="dialog" aria-modal="true" aria-label={t('searchAria')} ref={dialogRef}>
        <Command
          label={t('searchAria')}
          shouldFilter
          onKeyDown={(e) => { if (e.key === 'Escape') onOpenChange(false) }}
        >
          <Command.Input placeholder={t('searchPlaceholder')} autoFocus />
          <Command.List>
            <Command.Empty>{t('searchEmpty')}</Command.Empty>
            <Command.Group heading={`${t('busRailsHeading')} · ${RAIL_SEGMENTS.length}`}>
              {RAIL_SEGMENTS.map((s) => (
                <Command.Item
                  key={s.id}
                  value={`${s.name} ${BUSES[s.bus].label}`}
                  onSelect={() => { onPick(s.id); onOpenChange(false) }}
                >
                  <span className="ref">{BUSES[s.bus].label}</span>
                  <span>{s.name}</span>
                  <span className="ml-auto text-[12px] text-(--ink-3) tabular-nums">{s.members.length}</span>
                </Command.Item>
              ))}
            </Command.Group>
            {ORDER.map((d) => {
              const items = UNITS.filter((u) => u.domain === d)
              if (!items.length) return null
              return (
                <Command.Group key={d} heading={t(`dom_${d}`)}>
                  {items.map((u) => (
                    <Command.Item
                      key={u.id}
                      value={`${u.ref} ${u.name}`}
                      onSelect={() => { onPick(u.id); onOpenChange(false) }}
                    >
                      <span className="ref">{u.ref || '–'}</span>
                      <span>{formatUnitName(u.name)}</span>
                      {u.hasDetail && <i className="ml-auto size-1.5 bg-(--ink) shrink-0" />}
                    </Command.Item>
                  ))}
                </Command.Group>
              )
            })}
            <Command.Group heading={`${t('pinoutsHeading')} · ${pinItems.length}`}>
              {pinItems.map((p, i) => (
                <Command.Item
                  key={i}
                  value={p.value}
                  onSelect={() => { onPickPin(p.moduleId, p.net || p.pin); onOpenChange(false) }}
                >
                  <span className="ref">{p.moduleName} {p.pin}</span>
                  <span className="text-[13px] truncate">
                    {p.net && <span className="font-mono">{p.net}</span>}
                    {p.net && p.target ? ' → ' : ''}
                    <span className="text-(--ink-3)">{p.target}</span>
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </>,
    document.body,
  )
}
