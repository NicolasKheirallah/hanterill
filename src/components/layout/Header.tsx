"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { nav, site } from "@/lib/site";
import { Spring, run, stop, type Ticker } from "@/lib/spring";
import { Wordmark } from "./Wordmark";
import { AppearanceChoice, ThemeToggle } from "./ThemeToggle";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { CommandKButton } from "@/components/command/SiteCommand";
import "./nav.css";

/** The eight feature pages, in hub order (kept in step with redesign/Page.tsx). */
const FEATURES = [
  { key: "battery", href: "/features/battery-health" },
  { key: "diagnostics", href: "/features/vehicle-diagnostics" },
  { key: "live", href: "/features/live-data" },
  { key: "systems", href: "/features/system-telemetry" },
  { key: "reports", href: "/features/inspection-reports" },
  { key: "sessions", href: "/features/sessions-and-evidence" },
  { key: "service", href: "/features/service-functions" },
  { key: "walkthrough", href: "/features/walkthrough" },
] as const;

/** Pages that are not features but belong one level below the tabs. */
const MORE = [
  { key: "caseStudy", ns: "nav", href: "/case-study" },
  { key: "screenshots", ns: "footer", href: "/screenshots" },
  { key: "network", ns: "footer", href: "/network" },
  { key: "troubleshooting", ns: "footer", href: "/troubleshooting" },
  { key: "safety", ns: "footer", href: "/safety" },
  { key: "privacy", ns: "footer", href: "/privacy" },
] as const;

/** Tabs in the bar; Download is the one filled button, so it leaves the tab row. */
const TABS = nav.filter((n) => n.href !== "/download");
const RM = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Site navigation (design.md, Web shell).
 *
 * Desktop: the wordmark, four text tabs with one 2px ink underline that
 * follows the pointer and settles back on the current page, then Search,
 * the other language and a filled Download button. "Features" opens a panel
 * under the bar with all eight feature pages and the pages one level down;
 * it opens on hover (with a short intent delay), click, Enter or ArrowDown,
 * and closes on leave, Escape, a click outside or navigation. Its height runs
 * on a spring from wherever it is, so a quick in-out never jumps.
 *
 * Below 1024px the bar keeps only the wordmark, Search and Menu; everything
 * else, language and appearance included, lives in the full-height sheet.
 */
export function Header() {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const tf = useTranslations("footer");
  const tHub = useTranslations("features.hub");
  const label = (m: (typeof MORE)[number]) => (m.ns === "nav" ? t(m.key) : tf(`links.${m.key}`));

  const [panel, setPanel] = useState(false);
  const [sheet, setSheet] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const panelEl = useRef<HTMLDivElement>(null);
  const panelIn = useRef<HTMLDivElement>(null);
  const featBtn = useRef<HTMLButtonElement>(null);
  const sheetEl = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const activeHref = TABS.find((i) => isActive(i.href))?.href ?? null;

  /* ---------- the underline: rests on the current tab, follows the pointer ---------- */
  const line = useRef({ x: new Spring(0, { response: 0.3 }), w: new Spring(0, { response: 0.3 }), o: new Spring(0, { response: 0.2 }), tick: null as Ticker | null });
  const moveInk = useCallback((el: HTMLElement | null, instant = false) => {
    const L = line.current;
    const node = ink.current;
    if (!node) return;
    if (el) {
      L.x.t = el.offsetLeft;
      L.w.t = el.offsetWidth;
      L.o.t = 1;
      if (instant || L.o.x < 0.01) { L.x.snap(el.offsetLeft); L.w.snap(el.offsetWidth); }
    } else L.o.t = 0;
    if (RM()) { L.x.snap(L.x.t); L.w.snap(L.w.t); L.o.snap(L.o.t); }
    L.tick ??= (dt) => {
      L.x.step(dt); L.w.step(dt); L.o.step(dt);
      node.style.transform = `translateX(${L.x.x}px) scaleX(${Math.max(0, L.w.x)})`;
      node.style.opacity = String(Math.max(0, Math.min(1, L.o.x)));
      return !(L.x.rest && L.w.rest && L.o.rest);
    };
    run(L.tick);
  }, []);
  const restInk = useCallback(() => {
    const el = tabs.current?.querySelector<HTMLElement>(panel ? '[data-tab="/features"]' : `[data-tab="${activeHref}"]`) ?? null;
    moveInk(el);
  }, [activeHref, panel, moveInk]);
  useLayoutEffect(() => {
    const el = tabs.current?.querySelector<HTMLElement>(`[data-tab="${activeHref}"]`) ?? null;
    moveInk(el, true);
    const ro = new ResizeObserver(() => restInk());
    if (tabs.current) ro.observe(tabs.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHref]);
  useEffect(() => restInk(), [panel, restInk]);
  useEffect(() => () => { if (line.current.tick) stop(line.current.tick); }, []);

  /* ---------- the features panel: a height spring, interruptible ---------- */
  const h = useRef({ s: new Spring(0, { response: 0.34 }), tick: null as Ticker | null });
  useEffect(() => {
    const el = panelEl.current, inner = panelIn.current;
    if (!el || !inner) return;
    const H = h.current;
    H.s.t = panel ? inner.offsetHeight : 0;
    el.classList.toggle("open", panel);
    if (panel) el.style.visibility = "visible";
    if (RM()) H.s.snap(H.s.t);
    H.tick ??= (dt) => {
      H.s.step(dt);
      el.style.height = `${Math.max(0, H.s.x)}px`;
      el.style.visibility = H.s.x < 0.5 && H.s.t === 0 ? "hidden" : "visible";
      return !H.s.rest;
    };
    run(H.tick);
  }, [panel]);
  useEffect(() => () => { if (h.current.tick) stop(h.current.tick); }, []);

  const openSoon = () => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setPanel(true), 90); };
  const closeSoon = () => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setPanel(false), 180); };
  const holdOpen = () => clearTimeout(timer.current);

  // Navigation closes both surfaces.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPanel(false);
    setSheet(false);
  }, [pathname]);

  // Panel: Escape returns focus to its tab; a click outside closes it.
  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setPanel(false); featBtn.current?.focus(); }
    };
    const onDown = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node) && !panelEl.current?.contains(e.target as Node)) setPanel(false);
    };
    addEventListener("keydown", onKey);
    addEventListener("pointerdown", onDown);
    return () => { removeEventListener("keydown", onKey); removeEventListener("pointerdown", onDown); };
  }, [panel]);

  const onFeatKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setPanel(true);
      // after React has lifted `inert` and the panel is visible
      setTimeout(() => panelIn.current?.querySelector<HTMLElement>("a")?.focus(), 30);
    }
  };
  // Arrow keys move through the panel's links in reading order.
  const onPanelKey = (e: React.KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const links = [...(panelIn.current?.querySelectorAll<HTMLElement>("a") ?? [])];
    const k = links.indexOf(document.activeElement as HTMLElement);
    if (k < 0) return;
    e.preventDefault();
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    if (k + d < 0) { featBtn.current?.focus(); return; }
    links[Math.min(links.length - 1, k + d)]?.focus();
  };

  /* ---------- the sheet (below 1024px): scroll lock, Escape, Tab trap ---------- */
  useEffect(() => {
    if (!sheet) return;
    const { body } = document;
    const prev = [body.style.overflow, body.style.paddingRight];
    const gap = innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setSheet(false); menuBtn.current?.focus(); return; }
      if (e.key !== "Tab") return;
      const f = [menuBtn.current!, ...(sheetEl.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [])];
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    };
    addEventListener("keydown", onKey);
    requestAnimationFrame(() => sheetEl.current?.querySelector<HTMLElement>("a[href]")?.focus());
    return () => { body.style.overflow = prev[0]; body.style.paddingRight = prev[1]; removeEventListener("keydown", onKey); };
  }, [sheet]);
  // Growing past 1024px with the sheet open closes it.
  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const on = () => { if (mq.matches) setSheet(false); };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const featuresActive = isActive("/features");

  return (
    <>
      <header ref={bar} data-site-header data-menu-open={sheet ? "" : undefined} className="sn" onPointerLeave={closeSoon} onPointerEnter={holdOpen}>
        <div className="sn-bar">
          <Link href="/" className="sn-mark" aria-label={tc("homeAria")}>
            <Wordmark className="text-[22px]" />
          </Link>

          <nav className="sn-tabs" aria-label={tc("mainNav")} ref={tabs} onPointerLeave={restInk}>
            {TABS.map((item) =>
              item.href === "/features" ? (
                <button
                  key={item.href}
                  ref={featBtn}
                  type="button"
                  data-tab={item.href}
                  className={`sn-tab${featuresActive || panel ? " on" : ""}`}
                  aria-expanded={panel}
                  aria-controls="sn-panel"
                  aria-current={item.href === activeHref ? "page" : undefined}
                  onPointerEnter={(e) => { moveInk(e.currentTarget); openSoon(); }}
                  onClick={() => { clearTimeout(timer.current); setPanel((v) => !v); }}
                  onKeyDown={onFeatKey}
                >
                  {t(item.key)}
                  <span className="sn-caret" aria-hidden />
                </button>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  data-tab={item.href}
                  className={`sn-tab${item.href === activeHref ? " on" : ""}`}
                  aria-current={item.href === activeHref ? "page" : undefined}
                  onPointerEnter={(e) => { moveInk(e.currentTarget); closeSoon(); }}
                  onFocus={(e) => moveInk(e.currentTarget)}
                  onBlur={restInk}
                >
                  {t(item.key)}
                </Link>
              ),
            )}
            <span className="sn-ink" ref={ink} aria-hidden />
          </nav>

          <div className="sn-right">
            <CommandKButton />
            <span className="sn-wide"><ThemeToggle /></span>
            <span className="sn-wide"><LocaleSwitcher /></span>
            <Link href="/download" className={`sn-dl sn-wide${isActive("/download") ? " on" : ""}`} aria-current={isActive("/download") ? "page" : undefined}>
              {t("download")}
            </Link>
            <button
              ref={menuBtn}
              type="button"
              className="sn-menu"
              aria-expanded={sheet}
              aria-controls="mobile-menu"
              onClick={() => setSheet((v) => !v)}
            >
              <span className="sn-burger" aria-hidden><i /><i /></span>
              {sheet ? tc("closeMenu") : tc("menu")}
            </button>
          </div>
        </div>

        {/* Features panel (desktop). Inside the header so hovering from the
            tab into the panel never counts as leaving. */}
        <div id="sn-panel" className="sn-panel" ref={panelEl} onPointerEnter={holdOpen} aria-hidden={!panel} inert={!panel}>
          <div className="sn-panel-in" ref={panelIn} onKeyDown={onPanelKey}>
            <div className="sn-pwrap">
              <ol className="sn-feats">
                {FEATURES.map((f, k) => (
                  <li key={f.href} style={{ ["--k" as string]: k }}>
                    <Link href={f.href} aria-current={isActive(f.href) ? "page" : undefined} onClick={() => setPanel(false)}>
                      <span className="i">{k + 1}</span>
                      <span className="t">{tHub(`${f.key}.title`)}</span>
                      <span className="d">{tHub(`${f.key}.body`)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <div className="sn-more" style={{ ["--k" as string]: 8 }}>
                <p className="sn-h">{t("more")}</p>
                <ul>
                  {MORE.map((m) => (
                    <li key={m.href}>
                      <Link href={m.href} aria-current={isActive(m.href) ? "page" : undefined} onClick={() => setPanel(false)}>{label(m)}</Link>
                    </li>
                  ))}
                </ul>
                <Link className="sn-all" href="/features" onClick={() => setPanel(false)}>
                  {t("allFeatures")} <span aria-hidden>→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>
      <div className={`sn-scrim${panel ? " on" : ""}`} aria-hidden />

      {/* The sheet (below 1024px). Outside <header> so `fixed` resolves
          against the viewport, not the sticky band. */}
      <div
        id="mobile-menu"
        ref={sheetEl}
        className={`sn-sheet${sheet ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={tc("menu")}
        aria-hidden={!sheet}
        inert={!sheet}
      >
        <nav aria-label={tc("menu")}>
          <ul className="sn-big">
            {nav.map((item, k) => (
              <li key={item.href} style={{ ["--k" as string]: k }}>
                <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>{t(item.key)}</Link>
              </li>
            ))}
          </ul>
          <p className="sn-h" style={{ ["--k" as string]: 5 }}>{t("features")}</p>
          <ul className="sn-small two" style={{ ["--k" as string]: 6 }}>
            {FEATURES.map((f) => (
              <li key={f.href}><Link href={f.href} aria-current={isActive(f.href) ? "page" : undefined}>{tHub(`${f.key}.title`)}</Link></li>
            ))}
          </ul>
          <p className="sn-h" style={{ ["--k" as string]: 7 }}>{t("more")}</p>
          <ul className="sn-small two" style={{ ["--k" as string]: 8 }}>
            {MORE.map((m) => (
              <li key={m.href}><Link href={m.href} aria-current={isActive(m.href) ? "page" : undefined}>{label(m)}</Link></li>
            ))}
            <li><a href={site.repoUrl} target="_blank" rel="noreferrer">{t("github")} ↗</a></li>
          </ul>
          <div className="sn-settings" style={{ ["--k" as string]: 9 }}>
            <p className="sn-h">{t("settings")}</p>
            <div className="sn-settings-row">
              <LocaleSwitcher />
              <AppearanceChoice label={tf("appearance")} />
            </div>
          </div>
        </nav>
      </div>
    </>
  );
}
