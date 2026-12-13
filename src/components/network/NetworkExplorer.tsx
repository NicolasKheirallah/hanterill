"use client";

import { useReducedMotionSafe } from "@/lib/use-motion-prefs";
import { useTranslations } from "next-intl";
import { Choice } from "@/components/ui/Choice";

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  Background, BackgroundVariant, Controls, MiniMap, Panel, ReactFlow, ReactFlowProvider,
  getNodesBounds, getViewportForBounds, useEdgesState, useNodesState, useReactFlow,
  type EdgeMouseHandler, type Node, type NodeMouseHandler,
} from '@xyflow/react'
import {
  Search, Route, X, SlidersHorizontal, ImageDown, Link2, Check, Keyboard, PanelRight,
} from 'lucide-react'
import {
  BUSES, BUS_KEYS, CLUSTER_MEMBERS, DOMAINS, NODE_POS, RAW_EDGES, SEGMENT_BY_ID, STATS, UNIT_BY_ID,
  buildGraph, busStroke, formatUnitName, shortestPath,
  type AppEdge, type AppNode, type Bus, type ColorMode, type Domain, type TraceResult,
} from './graph'
import { ModuleNode, RailNode, ZoneNode } from './components/nodes'
import { TapEdge } from './components/edges'
import ModuleList from './components/ModuleList'
import BusDirectory from './components/BusDirectory'
import type { DrawerSel } from './components/DetailDrawer'
import '@xyflow/react/dist/style.css'
import './network.css'

const DetailDrawer = lazy(() => import('./components/DetailDrawer'))
const CommandK = lazy(() => import('./components/CommandK'))

const FIT_VIEW_OPTIONS = { padding: 0.06 } as const
const MINIMAP_STYLE = { background: 'var(--bg)' } as const
const BUS_EDGE_COUNTS: Record<Bus, number> = Object.fromEntries(
  BUS_KEYS.map((b) => [b, RAW_EDGES.filter((e) => e.bus === b).length]),
) as Record<Bus, number>

const NARROW_QUERY = '(max-width: 880px)'
const DOMAIN_KEYS = Object.keys(DOMAINS) as Domain[]

function useNarrow() {
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches)
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY)
    const onChange = () => setNarrow(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return narrow
}

const nodeTypes = { module: ModuleNode, zone: ZoneNode, rail: RailNode }
const edgeTypes = { tap: TapEdge }
const { nodes: initialNodes, edges: initialEdges } = buildGraph()

const subscribeNull = () => () => {}
const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

type ViewMode = 'schematic' | 'index' | 'buses'

function NetworkExplorerInner() {
  const t = useTranslations('network')
  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<AppEdge>(initialEdges)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [hoverEdgeId, setHoverEdgeId] = useState<string | null>(null)
  const [busesOn, setBusesOn] = useState<Record<Bus, boolean>>(
    () => Object.fromEntries(BUS_KEYS.map((b) => [b, BUSES[b].defaultOn])) as Record<Bus, boolean>)
  const [colorMode, setColorMode] = useState<ColorMode>('mono')
  const [showPeripherals, setShowPeripherals] = useState(false)
  const [collapsed, setCollapsed] = useState<Set<Domain>>(new Set())
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [trace, setTrace] = useState<{ from: string; result?: TraceResult } | null>(null)
  const [history, setHistory] = useState<string[]>([])
  const [pinFilterInit, setPinFilterInit] = useState<string | undefined>(undefined)
  const [pinFocus, setPinFocus] = useState<string | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [dockOpen, setDockOpen] = useState(true)
  const [copied, setCopied] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const narrow = useNarrow()
  const [view, setView] = useState<ViewMode>(
    () => (typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches ? 'index' : 'schematic'))
  const rf = useReactFlow()
  const hoverTimer = useRef<number | null>(null)
  const helpCloseRef = useRef<HTMLButtonElement>(null)
  const mac = useSyncExternalStore(subscribeNull, isMac, () => false)
  const reduce = useReducedMotionSafe()
  const motion = reduce ? 0 : 1

  useEffect(() => {
    if (helpOpen) helpCloseRef.current?.focus()
  }, [helpOpen])

  /* ---------------- visibility + highlight derivation ---------------- */
  const { visibleIds, neighborIds, hotEdgeIds, dimming } = useMemo(() => {
    const touched = new Set<string>()
    for (const e of RAW_EDGES) {
      if (!busesOn[e.bus]) continue
      touched.add(e.source); touched.add(e.target)
    }
    const visibleIds = new Set<string>()
    for (const u of UNIT_BY_ID.values()) {
      if (collapsed.has(u.domain)) continue
      if (u.peripheral && (!showPeripherals || !touched.has(u.id))) continue
      visibleIds.add(u.id)
    }
    for (const n of initialNodes) {
      if (n.type !== 'rail') continue
      const d = n.data
      if (busesOn[d.bus] && d.members.some((m: string) => visibleIds.has(m))) visibleIds.add(n.id)
    }
    const edgeVisible = (e: AppEdge) =>
      busesOn[e.data!.bus] && visibleIds.has(e.source) && visibleIds.has(e.target)

    const neighborIds = new Set<string>()
    const hotEdgeIds = new Set<string>()
    let dimming = false

    if (trace?.result) {
      dimming = true
      for (const id of trace.result.nodeIds) neighborIds.add(id)
      for (const id of trace.result.edgeIds) hotEdgeIds.add(id)
    } else {
      const focus = selectedId ?? hoverId
      if (focus) {
        dimming = selectedId !== null
        neighborIds.add(focus)
        for (const e of initialEdges) {
          if (!edgeVisible(e)) continue
          if (e.source === focus || e.target === focus) {
            hotEdgeIds.add(e.id)
            neighborIds.add(e.source)
            neighborIds.add(e.target)
          }
        }
      }
    }
    return { visibleIds, neighborIds, hotEdgeIds, dimming }
  }, [busesOn, showPeripherals, collapsed, selectedId, hoverId, trace])

  /* ---------------- apply to elements ---------------- */
  useEffect(() => {
    const fading = dimming || hoverId !== null || trace?.result != null
    setNodes((ns) => ns.map((n) => {
      if (n.type === 'zone') {
        const hidden = !!n.data.peripheral && !showPeripherals
        const isCollapsed = collapsed.has(n.data.domain)
        if (n.hidden === hidden && n.data.collapsed === isCollapsed) return n
        return { ...n, hidden, data: { ...n.data, collapsed: isCollapsed } }
      }
      const hidden = !visibleIds.has(n.id)
      const dim = dimming && !neighborIds.has(n.id)
      const isTraceEnd = trace && (trace.from === n.id || trace.result?.to === n.id)
      const cls = `${dim ? 'dim' : ''}${n.id === selectedId ? ' sel' : ''}${isTraceEnd ? ' trace-end' : ''}`
      if (n.type === 'rail') {
        if (n.hidden === hidden && n.className === cls && n.data.colorMode === colorMode) return n
        return { ...n, hidden, className: cls, data: { ...n.data, colorMode } }
      }
      if (n.hidden === hidden && n.className === cls) return n
      return { ...n, hidden, className: cls }
    }))
    setEdges((es) => es.map((e) => {
      const hidden = !busesOn[e.data!.bus] || !visibleIds.has(e.source) || !visibleIds.has(e.target)
      const hot = hotEdgeIds.has(e.id)
      const hovered = e.id === hoverEdgeId
      const faded = fading && !hot && !hovered
      const d = e.data!
      if (
        e.hidden === hidden &&
        d.hot === hot &&
        d.faded === faded &&
        d.hovered === hovered &&
        d.colorMode === colorMode
      ) return e
      return { ...e, hidden, data: { ...d, hot, faded, hovered, colorMode } }
    }))
  }, [visibleIds, neighborIds, hotEdgeIds, dimming, busesOn, collapsed, showPeripherals,
      selectedId, hoverId, hoverEdgeId, trace, colorMode, setNodes, setEdges])

  /* ---------------- selection / navigation ---------------- */
  const selectedRef = useRef<string | null>(null)
  useEffect(() => { selectedRef.current = selectedId }, [selectedId])

  const select = useCallback((id: string | null, center = false, fromBack = false) => {
    const prev = selectedRef.current
    if (!fromBack && prev && id && prev !== id) {
      setHistory((h) => [...h.slice(-19), prev])
    }
    setSelectedId(id)
    setPinFilterInit(undefined)
    setPinFocus(null)
    if (id) {
      setDockOpen(true)
      const u = UNIT_BY_ID.get(id)
      if (u?.peripheral) setShowPeripherals(true)
      if (u) setCollapsed((c) => {
        if (!c.has(u.domain)) return c
        const next = new Set(c); next.delete(u.domain); return next
      })
      if (center && view === 'schematic') requestAnimationFrame(() =>
        rf.fitView({ nodes: [{ id }], duration: 600 * motion, maxZoom: 1.15, padding: 2.2 }))
    }
  }, [rf, motion, view])

  const back = useCallback(() => {
    if (!history.length) return
    const prev = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    select(prev, true, true)
  }, [history, select])

  const onNetClick = useCallback((net: string) => {
    const seg = Array.from(SEGMENT_BY_ID.values()).find((s) => s.name.toLowerCase() === net.toLowerCase())
    if (seg) select(seg.id)
  }, [select])

  const completeTrace = useCallback((from: string, to: string) => {
    let result = shortestPath(from, to, (bus, nodeId) => busesOn[bus] && visibleIds.has(nodeId))
    if (!result) {
      result = shortestPath(from, to, () => true)
      if (result) {
        setBusesOn((s) => {
          const next = { ...s }
          for (const b of result!.buses) next[b] = true
          return next
        })
        if ([...result.nodeIds].some((id) => UNIT_BY_ID.get(id)?.peripheral)) setShowPeripherals(true)
      }
    }
    setTrace(result ? { from, result } : null)
  }, [busesOn, visibleIds])

  const startTrace = useCallback((fromId?: string) => {
    const start = fromId ?? (selectedId && UNIT_BY_ID.has(selectedId) ? selectedId : 'cem')
    setTrace({ from: start })
    setView('schematic')
  }, [selectedId])

  const onNodeClick = useCallback<NodeMouseHandler<AppNode>>((_, node) => {
    if (node.type === 'zone') {
      const domain = node.data.domain as Domain
      setCollapsed((c) => {
        const next = new Set(c)
        if (next.has(domain)) next.delete(domain); else next.add(domain)
        return next
      })
      return
    }
    if (trace && !trace.result && node.id !== trace.from && node.type === 'module') {
      completeTrace(trace.from, node.id)
      return
    }
    select(node.id)
  }, [select, trace, completeTrace])

  const onNodeMouseEnter = useCallback<NodeMouseHandler<AppNode>>((_, node) => {
    if (node.type === 'module' || node.type === 'rail') setHoverId(node.id)
  }, [])

  const onEdgeEnter = useCallback<EdgeMouseHandler<AppEdge>>((_, edge) => setHoverEdgeId(edge.id), [])
  const onEdgeLeave = useCallback<EdgeMouseHandler<AppEdge>>(() => setHoverEdgeId(null), [])

  const onEdgeClick = useCallback<EdgeMouseHandler<AppEdge>>((_, edge) => {
    if (!selectedId || (edge.source !== selectedId && edge.target !== selectedId)) return
    const otherId = edge.source === selectedId ? edge.target : edge.source
    const seg = SEGMENT_BY_ID.get(otherId)
    const text = seg ? seg.name : (UNIT_BY_ID.get(otherId)?.ref || UNIT_BY_ID.get(otherId)?.name || '')
    if (!text) return
    setPinFocus(null)
    setTimeout(() => setPinFocus(text), 30)
  }, [selectedId])

  const onPinHighlight = useCallback((unitId: string | null) => {
    if (!unitId) return
    setHoverId(unitId)
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => setHoverId(null), 2600)
  }, [])

  useEffect(() => () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
  }, [])

  /* ---------------- export & share ---------------- */
  const exportPng = useCallback(async () => {
    const viewport = document.querySelector<HTMLElement>('.react-flow__viewport')
    if (!viewport || exporting) return
    setExporting(true)
    try {
      const bounds = getNodesBounds(rf.getNodes().filter((n) => !n.hidden))
      const pad = 60
      bounds.x -= pad * 2.2; bounds.width += pad * 3.2
      bounds.y -= pad; bounds.height += pad * 2
      const scale = Math.min(2, 4200 / bounds.width)
      const w = Math.round(bounds.width * scale)
      const h = Math.round(bounds.height * scale)
      const vp = getViewportForBounds(bounds, w, h, 0.1, 4, 0)
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
      const { toPng } = await import('html-to-image')
      const url = await toPng(viewport, {
        backgroundColor: bg || '#171717',
        width: w,
        height: h,
        pixelRatio: 1,
        style: {
          width: `${w}px`,
          height: `${h}px`,
          transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})`,
        },
        filter: (el) => !(el as HTMLElement).classList?.contains('edge-tip'),
      })
      const a = document.createElement('a')
      a.download = 'cma-network-explorer.png'
      a.href = url
      a.click()
    } finally {
      setExporting(false)
    }
  }, [rf, exporting])

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* clipboard unavailable */ }
  }, [])

  /* ---------------- deep-linking + URL sync ---------------- */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const p = new URLSearchParams(location.search)
    if (p.get('peripherals') === '1') setShowPeripherals(true)
    const nets = p.get('nets')
    if (nets !== null) {
      const on = new Set(nets.split(',').filter(Boolean))
      setBusesOn(Object.fromEntries(BUS_KEYS.map((b) => [b, on.has(b)])) as Record<Bus, boolean>)
    }
    const col = p.get('collapsed')
    if (col) setCollapsed(new Set(col.split(',').filter((d) => d in DOMAINS) as Domain[]))
    const sel = p.get('select')
    if (sel && (UNIT_BY_ID.has(sel) || SEGMENT_BY_ID.has(sel))) setTimeout(() => select(sel, true), 350)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */

  const urlSynced = useRef(false)
  useEffect(() => {
    if (!urlSynced.current) { urlSynced.current = true; return }
    const p = new URLSearchParams(location.search)
    if (selectedId) p.set('select', selectedId); else p.delete('select')
    if (showPeripherals) p.set('peripherals', '1'); else p.delete('peripherals')
    const defaults = BUS_KEYS.every((b) => busesOn[b] === BUSES[b].defaultOn)
    if (!defaults) p.set('nets', BUS_KEYS.filter((b) => busesOn[b]).join(',')); else p.delete('nets')
    if (collapsed.size) p.set('collapsed', [...collapsed].join(',')); else p.delete('collapsed')
    const q = p.toString()
    window.history.replaceState(null, '', q ? `?${q}` : location.pathname)
  }, [selectedId, busesOn, showPeripherals, collapsed])

  /* ---------------- keyboard ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape') {
        if (helpOpen) setHelpOpen(false)
        else if (trace) setTrace(null)
        else setSelectedId(null)
      }
      if (e.key === 'f') rf.fitView({ duration: 500 * motion, padding: 0.06 })
      if (e.key === '?') setHelpOpen((o) => !o)
      if (e.key.startsWith('Arrow') && selectedId && NODE_POS.has(selectedId)) {
        e.preventDefault()
        const cur = NODE_POS.get(selectedId)!
        const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2
        const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!
        let best: string | null = null, bestScore = Infinity
        for (const [id, p] of NODE_POS) {
          if (id === selectedId || !visibleIds.has(id)) continue
          const dx = p.x + p.w / 2 - cx, dy = p.y + p.h / 2 - cy
          const along = dx * dir[0] + dy * dir[1]
          if (along <= 0) continue
          const ortho = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0])
          const score = along + ortho * 2.5
          if (score < bestScore) { bestScore = score; best = id }
        }
        if (best) select(best, true)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [rf, trace, selectedId, visibleIds, select, helpOpen, motion])

  /* ---------------- drawer selection ---------------- */
  const drawerSel: DrawerSel | null = useMemo(() => {
    if (!selectedId) return null
    const seg = SEGMENT_BY_ID.get(selectedId)
    if (seg) return { kind: 'segment', segment: seg }
    const unit = UNIT_BY_ID.get(selectedId)
    return unit ? { kind: 'unit', unit } : null
  }, [selectedId])

  const traceFromU = trace ? UNIT_BY_ID.get(trace.from) : null
  const traceToU = trace?.result ? UNIT_BY_ID.get(trace.result.to) : null
  const traceFromName = traceFromU ? `${traceFromU.ref} ${formatUnitName(traceFromU.name)}`.trim() : (trace?.from ?? '')
  const traceToName = traceToU ? `${traceToU.ref} ${formatUnitName(traceToU.name)}`.trim() : ''

  const focusDomain = useCallback((domain: Domain) => {
    if (domain === 'peripheral') setShowPeripherals(true)
    setCollapsed((c) => {
      if (!c.has(domain)) return c
      const next = new Set(c); next.delete(domain); return next
    })
    setView('schematic')
    requestAnimationFrame(() => {
      rf.fitView({ nodes: [{ id: `zone-${domain}` }], duration: 500 * motion, padding: 0.18 })
    })
  }, [rf, motion])

  const onNodeMouseLeave = useCallback(() => setHoverId(null), [])
  const onPaneClick = useCallback(() => { if (!trace?.result) setSelectedId(null) }, [trace?.result])
  const minimapNodeColor = useCallback((n: Node) => {
    if (n.type === 'zone') return 'transparent'
    if (n.type === 'rail') return busStroke((n.data as { bus: Bus }).bus, colorMode)
    return (n.data as { cat?: string }).cat === 'power' ? 'var(--status-error)' : 'var(--ink-3)'
  }, [colorMode])

  const bodyClass = [
    'nw-body',
    !filtersOpen ? 'rail-closed' : 'rail-open-mob',
    !dockOpen ? 'dock-closed' : '',
    narrow && selectedId && dockOpen ? 'dock-open-mob' : '',
  ].filter(Boolean).join(' ')

  return (
    <div className="nw-shell">
      {/* ————— single flat Spec Grammar workbench toolbar ————— */}
      <div className="nw-bar" role="toolbar" aria-label={t('toolbarAria')}>
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          className="nw-sq"
          aria-label={t('toggleFilters')}
          aria-expanded={filtersOpen}
          aria-controls="cma-filters"
          title={t('toggleFilters')}
        >
          <SlidersHorizontal size={15} />
        </button>

        <Choice
          value={view}
          onChange={setView}
          label={t('viewSwitchAria')}
          className="nw-choice-bar"
          options={[
            { id: 'schematic', label: t('viewSchematic') },
            { id: 'index', label: t('viewIndex') },
            { id: 'buses', label: t('viewBuses') },
          ]}
        />

        <span className="nw-bar-sep" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="nw-search-btn"
        >
          <Search size={14} className="shrink-0" />
          <span className="grow">{t('searchButton')}</span>
          <kbd className="nw-kbd hidden sm:inline-block">{mac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>

        <div className="nw-actions">
          <button
            type="button"
            onClick={() => trace ? setTrace(null) : startTrace()}
            aria-pressed={!!trace}
            className="nw-tbtn live"
            title={t('tracePathTitle')}
          >
            <Route size={14} />
            <span className="hidden sm:inline">{t('tracePath')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPeripherals((v) => !v)}
            aria-pressed={showPeripherals}
            className="nw-tbtn"
            title={t('peripheralsTitle')}
          >
            <span className="hidden sm:inline">{t('peripherals')}</span>
            <span className="font-mono text-[12px] tabular-nums">{STATS.peripherals}</span>
          </button>
          <button
            type="button"
            onClick={copyLink}
            className="nw-sq hidden sm:grid"
            aria-label={t('copyLink')}
            title={t('copyLink')}
          >
            {copied ? <Check size={15} /> : <Link2 size={15} />}
          </button>
          <button
            type="button"
            onClick={exportPng}
            disabled={exporting || view !== 'schematic'}
            className="nw-sq hidden sm:grid"
            aria-label={t('exportPng')}
            title={t('exportPng')}
          >
            <ImageDown size={15} />
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="nw-sq hidden md:grid"
            aria-label={t('shortcutsTitle')}
            title={`${t('shortcutsTitle')} (?)`}
          >
            <Keyboard size={15} />
          </button>
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            aria-pressed={dockOpen}
            className="nw-sq"
            aria-label={t('toggleInspector')}
            title={t('toggleInspector')}
          >
            <PanelRight size={15} />
          </button>
        </div>
      </div>

      {/* ————— three-column flat body: Layers | Stage | Docked Inspector ————— */}
      <div className={bodyClass}>
        {/* Left Rail: Wire coding, Bus layers, Domains */}
        <aside id="cma-filters" className="nw-rail" aria-label={t('layersRailAria')}>
          <div className="nw-rail-sec">
            <div className="nw-rail-hd">
              <span className="nw-rail-title">{t('wireCoding')}</span>
            </div>
            <div className="nw-seg" role="group" aria-label={t('wireCoding')}>
              <button
                type="button"
                aria-pressed={colorMode === 'mono'}
                onClick={() => setColorMode('mono')}
              >
                {t('modeMono')}
              </button>
              <button
                type="button"
                aria-pressed={colorMode === 'proto'}
                onClick={() => setColorMode('proto')}
              >
                {t('modeProto')}
              </button>
            </div>
          </div>

          <div className="nw-rail-sec">
            <div className="nw-rail-hd">
              <span className="nw-rail-title">{t('networks')}</span>
              <button
                type="button"
                className="nw-rail-act"
                onClick={() => setBusesOn(Object.fromEntries(BUS_KEYS.map((b) => [b, BUSES[b].defaultOn])) as Record<Bus, boolean>)}
              >
                {t('reset')}
              </button>
            </div>
            <div className="nw-bus-list">
              {BUS_KEYS.map((b) => {
                const on = busesOn[b]
                const count = BUS_EDGE_COUNTS[b]
                const stroke = busStroke(b, colorMode)
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBusesOn((s) => ({ ...s, [b]: !s[b] }))}
                    aria-pressed={on}
                    className="nw-bus-row"
                  >
                    <svg width="28" height="10" viewBox="0 0 28 10" aria-hidden="true">
                      <line
                        x1="0" y1="5" x2="28" y2="5"
                        stroke={stroke}
                        strokeWidth={BUSES[b].width}
                        strokeDasharray={BUSES[b].dash}
                      />
                    </svg>
                    <span>{BUSES[b].label}</span>
                    <span className="cnt">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="nw-rail-sec">
            <div className="nw-rail-hd">
              <span className="nw-rail-title">{t('domains')}</span>
              {collapsed.size > 0 && (
                <button type="button" className="nw-rail-act" onClick={() => setCollapsed(new Set())}>
                  {t('expandAll')}
                </button>
              )}
            </div>
            <div className="nw-dom-list">
              {DOMAIN_KEYS.map((dom) => {
                const count = CLUSTER_MEMBERS.get(dom)?.length ?? 0
                const col = collapsed.has(dom)
                const domLabel = t(`dom_${dom}`)
                return (
                  <div key={dom} className={`nw-dom-row${col ? ' col' : ''}`}>
                    <button
                      type="button"
                      className="dn"
                      onClick={() => focusDomain(dom)}
                      title={domLabel}
                    >
                      {domLabel}
                    </button>
                    <span className="dc">{count}</span>
                    <button
                      type="button"
                      className="dtog"
                      aria-label={`${col ? t('expand') : t('collapse')} ${domLabel}`}
                      onClick={() => setCollapsed((c) => {
                        const next = new Set(c)
                        if (next.has(dom)) next.delete(dom); else next.add(dom)
                        return next
                      })}
                    >
                      {col ? '+' : '−'}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="nw-legend">
            <div className="nw-leg-row">
              <span className="nw-leg-sq" />
              <span>{t('legendDocumented', { count: STATS.documented })}</span>
            </div>
            <div className="nw-leg-row">
              <span className="nw-leg-hv" />
              <span>{t('legendHv')}</span>
            </div>
            <div>{t('legendLines')}</div>
          </div>
        </aside>

        {/* Center Stage: Schematic | Index | Buses */}
        <div className="nw-stage">
          {view === 'index' ? (
            <ModuleList selectedId={selectedId} onPick={(id) => select(id)} />
          ) : view === 'buses' ? (
            <BusDirectory onPick={(id) => select(id)} />
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodeClick={onNodeClick}
              onNodeMouseEnter={onNodeMouseEnter}
              onNodeMouseLeave={onNodeMouseLeave}
              onEdgeClick={onEdgeClick}
              onEdgeMouseEnter={onEdgeEnter}
              onEdgeMouseLeave={onEdgeLeave}
              onPaneClick={onPaneClick}
              fitView
              fitViewOptions={FIT_VIEW_OPTIONS}
              minZoom={0.12}
              maxZoom={3}
              nodesConnectable={false}
              nodesDraggable={false}
              edgesFocusable={false}
            >
              <Background variant={BackgroundVariant.Dots} gap={26} size={1.1} color="var(--line)" />
              <Controls position="bottom-right" showInteractive={false} />
              <MiniMap
                position="bottom-left"
                pannable zoomable
                className="app-minimap"
                style={MINIMAP_STYLE}
                maskColor="color-mix(in srgb, var(--ink) 8%, transparent)"
                nodeColor={minimapNodeColor}
              />

              {trace && (
                <Panel position="top-center" role="status">
                  <div className="trace-banner">
                    <span className="t-tag">
                      <i aria-hidden="true" />
                      {trace.result ? `${trace.result.hops} ${trace.result.hops === 1 ? t('hopSingular') : t('hopPlural')}` : t('tracingTag')}
                    </span>
                    {!trace.result ? (
                      <span className="text-(--ink-3)">
                        <span className="text-(--ink) font-medium">{traceFromName}</span> · {t('tracePickDest')}
                      </span>
                    ) : (
                      <span className="text-(--ink-3)">
                        <span className="text-(--ink) font-medium">{traceFromName}</span> → <span className="text-(--ink) font-medium">{traceToName}</span>
                        {' · '}
                        {trace.result.buses.map((b) => (
                          <i
                            key={b}
                            role="img" aria-label={BUSES[b].label}
                            title={BUSES[b].label}
                            className="inline-block size-2 ml-1 align-middle"
                            style={{ background: busStroke(b, colorMode) }}
                          />
                        ))}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setTrace(null)}
                      aria-label={t('clearTrace')}
                      className="ml-2 size-8 grid place-items-center border border-(--line-strong) hover:border-(--ink)"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </Panel>
              )}
            </ReactFlow>
          )}
        </div>

        {/* Right Docked Inspector (zero overlap with canvas) */}
        <Suspense fallback={<aside className="nw-dock" />}>
          <DetailDrawer
            sel={drawerSel}
            colorMode={colorMode}
            onClose={() => {
              setSelectedId(null)
              if (narrow) setDockOpen(false)
            }}
            onSelect={(id) => select(id, true)}
            onCenter={(id) => {
              setView('schematic')
              requestAnimationFrame(() =>
                rf.fitView({ nodes: [{ id }], duration: 600 * motion, maxZoom: 1.15, padding: 2.2 }))
            }}
            onBack={back}
            canBack={history.length > 0}
            onTrace={(fromId) => startTrace(fromId)}
            pinFilterInit={pinFilterInit}
            pinFocus={pinFocus}
            onPinHighlight={onPinHighlight}
            onNetClick={onNetClick}
          />
        </Suspense>
      </div>

      {/* Keyboard shortcuts modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center" onClick={() => setHelpOpen(false)}>
          <div className="absolute inset-0 bg-black/45" />
          <div
            className="relative w-[440px] max-w-[calc(100vw-24px)] border border-(--ink) border-t-2 bg-(--bg)"
            role="dialog"
            aria-label={t('shortcutsTitle')}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-(--line) flex items-center justify-between">
              <span className="text-[15px] font-medium">{t('shortcutsTitle')}</span>
              <button
                ref={helpCloseRef}
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label={t('close')}
                className="nw-sq"
                style={{ width: 36, height: 36 }}
              >
                <X size={14} />
              </button>
            </div>
            <div className="px-5 py-4 flex flex-col gap-2.5 text-[13.5px]">
              {([
                [mac ? '⌘K' : 'Ctrl+K', t('shortcutSearch')],
                ['↑ ↓ ← →', t('shortcutHop')],
                ['F', t('shortcutFit')],
                ['Esc', t('shortcutEsc')],
                ['?', t('shortcutHelp')],
              ] as const).map(([k, d]) => (
                <div key={k} className="flex items-center gap-4">
                  <kbd className="nw-kbd min-w-24 text-center">{k}</kbd>
                  <span className="text-(--ink-3)">{d}</span>
                </div>
              ))}
              <div className="mt-2 pt-3 border-t border-(--line) text-[12.5px] text-(--ink-3) leading-relaxed">
                {t('shortcutsFootnote')}
              </div>
            </div>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        {paletteOpen && (
          <CommandK
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            onPick={(id) => select(id, true)}
            onPickPin={(moduleId, filter) => {
              select(moduleId, true)
              setTimeout(() => setPinFilterInit(filter), 50)
            }}
          />
        )}
      </Suspense>
    </div>
  )
}

export default function NetworkExplorerPage() {
  return (
    <ReactFlowProvider>
      <NetworkExplorerInner />
    </ReactFlowProvider>
  )
}
