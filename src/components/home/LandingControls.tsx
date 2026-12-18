"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Spring, run, stop, type Ticker } from "@/lib/spring";
import { ChoiceRow, RM, cssVar } from "@/components/redesign/fx";

/* ============================================================
   Vehicles: filter with FLIP, rows glide on the shared spring.
============================================================ */
export type VehicleRow = { g: string; p: string; m: string; d: string; s: string };

export function VehicleList({ rows, filters, statuses, label }: {
  rows: VehicleRow[];
  filters: { id: string; label: string }[];
  statuses: Record<string, string>;
  label: string;
}) {
  const [f, setF] = useState("all");
  const list = useRef<HTMLDivElement>(null);
  const first = useRef<Map<Element, number> | null>(null);
  const wasHidden = useRef<Set<number>>(new Set());

  const pick = (v: string) => {
    const els = [...(list.current?.querySelectorAll(".vrow") ?? [])];
    first.current = new Map(els.map((r) => [r, r.getBoundingClientRect().top]));
    setF(v);
  };
  useLayoutEffect(() => {
    const els = [...(list.current?.querySelectorAll<HTMLElement>(".vrow") ?? [])];
    const before = first.current;
    first.current = null;
    if (before && !RM()) {
      const root = list.current!;
      const dur = parseInt(cssVar(root, "--spring-dur")) || 600;
      const ease = cssVar(root, "--spring") || "ease";
      els.forEach((r, i) => {
        if (r.hidden) return;
        const was = before.get(r) ?? 0, now = r.getBoundingClientRect().top;
        const appeared = wasHidden.current.has(i);
        r.animate(
          appeared ? [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }] : [{ transform: `translateY(${was - now}px)` }, { transform: "none" }],
          { duration: dur, easing: ease, delay: i * 30 },
        );
      });
    }
    wasHidden.current = new Set(els.map((r, i) => (r.hidden ? i : -1)).filter((i) => i >= 0));
  }, [f]);

  return (
    <>
      <ChoiceRow className="rv" style={{ ["--i" as string]: 2 }} label={label} value={f} onChange={pick} options={filters} />
      <div className="vlist" ref={list}>
        {rows.map((r, k) => (
          <div className="vrow" key={k} hidden={!(f === "all" || r.g === f)}>
            <span className="p">{r.p}</span>
            <span className="models">{r.m}<span className="label">{r.d}</span></span>
            <span className={`status ${r.s === "none" || r.s === "det" ? "" : r.s}`}><i />{statuses[r.s]}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ============================================================
   Hold to confirm: the write asks first, and you hold to commit.
   Releasing early springs the fill back with its own velocity.
============================================================ */
export function HoldConfirm() {
  const tsf = useTranslations("landing.safety");
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const hold = useRef<HTMLButtonElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [txt, setTxt] = useState<"hold" | "keep" | "cleared">("hold");
  const [result, setResult] = useState("");
  const ctl = useRef<{ start: (e?: Event) => void; stop: () => void } | null>(null);

  const openBox = (o: boolean) => {
    const el = box.current!;
    const from = el.getBoundingClientRect().height;
    el.style.height = o ? "auto" : "0px";
    const to = el.getBoundingClientRect().height;
    el.style.height = `${from}px`;
    setOpen(o);
    if (RM()) { el.style.height = o ? "auto" : "0px"; if (o) hold.current?.focus(); return; }
    const s = new Spring(from, { response: 0.4, damping: 1 });
    s.t = to;
    run((dt) => {
      s.step(dt);
      el.style.height = `${Math.max(0, s.x)}px`;
      if (s.rest) { el.style.height = o ? "auto" : "0px"; if (o) hold.current?.focus(); }
      return !s.rest;
    });
  };

  useEffect(() => {
    const h = new Spring(0, { response: 0.34, damping: 1 });
    let holding = false, done = false, p = 0;
    const HOLD = 1.1;
    const paint = () => { if (fill.current) fill.current.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`; };
    const tick: Ticker = (dt) => {
      if (holding) { p = Math.min(1, p + dt / HOLD); h.snap(p); if (p >= 1) { holding = false; done = true; finish(); } }
      else { h.step(dt); p = Math.max(0, h.x); }
      paint();
      return holding || !h.rest;
    };
    const finish = () => {
      setTxt("cleared");
      setResult(tsf("result"));
      window.setTimeout(() => {
        openBox(false);
        done = false; p = 0; h.snap(0); paint();
        btn.current?.focus();
      }, 2200);
    };
    ctl.current = {
      start: (e) => { if (done) return; e?.preventDefault?.(); holding = true; setTxt("keep"); run(tick); },
      stop: () => { if (!holding) return; holding = false; if (!done) { setTxt("hold"); h.x = p; h.t = 0; run(tick); } },
    };
    return () => stop(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const label = txt === "hold" ? tsf("hold") : txt === "keep" ? tsf("keep") : tsf("cleared");
  return (
    <div className="write rv" style={{ ["--i" as string]: 2 }}>
      <h3>{tsf("tryH")}</h3>
      <p className="muted">{tsf("tryP")}</p>
      <div>
        <button
          ref={btn}
          className="btn primary"
          type="button"
          aria-expanded={open}
          aria-controls="hx-confirm"
          disabled={open}
          onClick={() => { setResult(""); setTxt("hold"); openBox(true); }}
        >
          {open ? tsf("waiting") : tsf("clear")}
        </button>
      </div>
      <div className="confirm" id="hx-confirm" ref={box}>
        <div className="confirm-inner">
          <div className="notice warn"><span className="tag">{tsf("checkTag")}</span><span>{tsf("checkText")}</span></div>
          <div className="actions">
            <button
              ref={hold}
              className="btn hold"
              type="button"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); ctl.current?.start(e.nativeEvent); }}
              onPointerUp={() => ctl.current?.stop()}
              onPointerCancel={() => ctl.current?.stop()}
              onLostPointerCapture={() => ctl.current?.stop()}
              onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) ctl.current?.start(e.nativeEvent); }}
              onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") ctl.current?.stop(); }}
              onClick={(e) => e.preventDefault()}
            >
              <span>{label}</span>
              <span className="fill" ref={fill} aria-hidden><span>{label}</span></span>
            </button>
            <button className="btn secondary" type="button" onClick={() => { openBox(false); btn.current?.focus(); }}>
              {tsf("cancel")}
            </button>
          </div>
          <p className="small muted" aria-live="polite">{result}</p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   FAQ: height follows a spring, interruptible.
============================================================ */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const offs: (() => void)[] = [];
    el.querySelectorAll("details").forEach((d) => {
      const sum = d.querySelector("summary")!, ans = d.querySelector<HTMLElement>(".ans")!;
      let s: Spring | null = null, ticking = false;
      const onClick = (e: Event) => {
        if (RM()) return;
        e.preventDefault();
        const opening = !d.open || d.dataset.closing === "1";
        const from = d.open ? ans.getBoundingClientRect().height : 0;
        if (opening) { d.open = true; d.dataset.closing = "0"; }
        ans.style.height = "auto";
        const full = ans.scrollHeight;
        s = s || new Spring(from, { response: 0.36, damping: 1 });
        if (!ticking) s.x = from;
        s.t = opening ? full : 0;
        d.dataset.closing = opening ? "0" : "1";
        ans.style.height = `${s.x}px`;
        if (!ticking) {
          ticking = true;
          const sp = s;
          run((dt) => {
            sp.step(dt);
            ans.style.height = `${Math.max(0, sp.x)}px`;
            if (sp.rest) {
              ticking = false;
              if (d.dataset.closing === "1") { d.open = false; d.dataset.closing = "0"; }
              ans.style.height = "";
              return false;
            }
            return true;
          });
        }
      };
      sum.addEventListener("click", onClick);
      offs.push(() => sum.removeEventListener("click", onClick));
    });
    return () => offs.forEach((f) => f());
  }, []);
  return (
    <div className="faq rv" style={{ ["--i" as string]: 1 }} ref={root}>
      {items.map((it) => (
        <details key={it.q}>
          <summary>{it.q}<span className="pm" /></summary>
          <div className="ans"><p>{it.a}</p></div>
        </details>
      ))}
    </div>
  );
}

/* ============================================================
   Download: the row for this machine moves to the top.
============================================================ */
export type DownloadRow = { os: "mac" | "win" | "linux"; name: string; formats: string; href: string };

export function DownloadList({ rows, detected }: { rows: DownloadRow[]; detected: string }) {
  const [os, setOs] = useState<string>("");
  useEffect(() => {
    const ua = navigator.userAgent;
    const id = /Mac/.test(ua) ? "mac" : /Win/.test(ua) ? "win" : /Linux/.test(ua) ? "linux" : "";
    // after mount only: the server cannot know the visitor's system
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOs(id);
  }, []);
  const sorted = os ? [...rows].sort((a, b) => Number(b.os === os) - Number(a.os === os)) : rows;
  return (
    <ul className="dl rv" style={{ ["--i" as string]: 2 }}>
      {sorted.map((r) => (
        <li key={r.os}>
          <Link href={r.href}>
            <span><span className="os">{r.name}</span>{r.os === os ? <span className="detected">{detected}</span> : null}</span>
            <span className="label mono">{r.formats}</span>
            <span className="arrow" aria-hidden>→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
