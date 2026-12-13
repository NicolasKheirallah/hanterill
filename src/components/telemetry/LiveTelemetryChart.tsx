"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { useInView } from "motion/react";
import { Pause, Play } from "lucide-react";
import { useReducedMotionSafe } from "@/lib/use-motion-prefs";
import {
  channelById,
  channels,
  defaultChannels,
  sample,
  type ChannelId,
} from "@/lib/telemetry-sim";
import { cn } from "@/lib/cn";

/** Fixed 15-second window; no speed or window controls - the chart is just live. */
const WINDOW_SEC = 15;
const SERIES_VARS = ["--accent", "--status-info", "--live"] as const;
/** Fallbacks; the real values are read from CSS at draw time (canvas cannot resolve var()). */
const SERIES_COLORS = ["#ffffff", "#a6a6a6", "#e8a93a"];

type PresetId = "highway" | "fastcharge" | "thermal";
const PRESETS: Record<PresetId, { en: string; sv: string; channels: ChannelId[]; offset: number }> = {
  highway: { en: "Highway cruise", sv: "Landsväg", channels: defaultChannels, offset: 0 },
  fastcharge: { en: "DC fast charge", sv: "DC-snabbladdning", channels: channels.slice(0, 2).map((c) => c.id), offset: 42 },
  thermal: { en: "Heat pump & thermal", sv: "Värmepump & kyla", channels: channels.slice(-2).map((c) => c.id), offset: 95 },
};

/**
 * Continuously moving telemetry. The render loop runs on requestAnimationFrame
 * and writes straight to a canvas, so React never re-renders per frame. It
 * starts itself when the section scrolls into view and stops when it scrolls
 * away or under reduced motion (which shows a static window with a slow
 * periodic tick instead). Pointer and keyboard move a read-out crosshair; they
 * do not stop the trace.
 */
export function LiveTelemetryChart() {
  const tl = useTranslations("telemetry");
  const locale = useLocale();
  const reduce = useReducedMotionSafe();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readoutRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef, { amount: 0.3 });

  const label = useCallback((id: ChannelId) => tl(`channelNames.${id}`), [tl]);
  const labelRef = useRef(label);
  useEffect(() => {
    labelRef.current = label;
  }, [label]);
  const localeRef = useRef(locale);
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  const [active, setActive] = useState<ChannelId[]>(defaultChannels);
  const [preset, setPreset] = useState<PresetId>("highway");
  const [paused, setPaused] = useState(false);

  const applyPreset = (id: PresetId) => {
    setPreset(id);
    setActive(PRESETS[id].channels);
  };

  const clock = useRef({ t: 0, last: 0 });
  const raf = useRef<number | null>(null);
  const hoverX = useRef<number | null>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);

  // Theme colors are resolved once per theme change, not per frame: canvas
  // cannot read CSS custom properties itself.
  const palette = useRef<{ line: string; lineStrong: string; series: string[] } | null>(null);
  useEffect(() => {
    const read = () => {
      const cs = getComputedStyle(document.documentElement);
      palette.current = {
        line: cs.getPropertyValue("--line").trim() || "#3d3d3d",
        lineStrong: cs.getPropertyValue("--line-strong").trim() || "#5a5a5a",
        series: SERIES_VARS.map((v, i) => cs.getPropertyValue(v).trim() || SERIES_COLORS[i]),
      };
    };
    read();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", read);
    window.addEventListener("hanterill-theme-change", read);
    return () => {
      mq.removeEventListener("change", read);
      window.removeEventListener("hanterill-theme-change", read);
    };
  }, []);

  // Keyboard point inspection. Moves `hoverX` in ~80 steps across the canvas and
  // mirrors the read-out into an aria-live region. The trace keeps running.
  function inspectByKey(e: React.KeyboardEvent<HTMLCanvasElement>) {
    const w = canvasRef.current?.clientWidth ?? 0;
    if (!w) return;
    const step = w / 80;
    const cur = hoverX.current ?? w;
    let next: number | null = cur;
    switch (e.key) {
      case "ArrowRight": next = Math.min(w, cur + step); break;
      case "ArrowLeft": next = Math.max(0, cur - step); break;
      case "Home": next = 0; break;
      case "End": next = w; break;
      case "Escape":
        hoverX.current = null;
        if (liveRef.current) liveRef.current.textContent = "";
        return;
      default:
        return;
    }
    e.preventDefault();
    hoverX.current = next;
    draw();
    if (liveRef.current && readoutRef.current) {
      liveRef.current.textContent = readoutRef.current.textContent;
    }
  }

  const canvasSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const timeFmtRef = useRef<{ locale: string; fmt: Intl.DateTimeFormat } | null>(null);
  const lastReadoutMsRef = useRef(0);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const update = () => {
      canvasSizeRef.current = { w: canvas.clientWidth, h: canvas.clientHeight };
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  const draw = useCallback((forceReadout = false) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvasSizeRef.current.w || canvas.clientWidth;
    const h = canvasSizeRef.current.h || canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const pal = palette.current ?? {
      line: "#3d3d3d",
      lineStrong: "#5a5a5a",
      series: [...SERIES_COLORS],
    };
    const line = pal.line;
    const lineStrong = pal.lineStrong;
    const seriesColor = (i: number) => pal.series[i % pal.series.length];
    const now = clock.current.t;
    const win = WINDOW_SEC;
    const t0 = Math.max(0, now - win);
    const pad = { l: 4, r: 4, t: 8, b: 8 };
    const px = (t: number) => pad.l + ((t - t0) / (now - t0 || 1)) * (w - pad.l - pad.r);

    // baseline grid
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    for (const f of [0.25, 0.5, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(pad.l, pad.t + f * (h - pad.t - pad.b));
      ctx.lineTo(w - pad.r, pad.t + f * (h - pad.t - pad.b));
      ctx.stroke();
    }
    ctx.setLineDash([]);

    const ids = activeRef.current;
    const readout: string[] = [];
    ids.forEach((id, i) => {
      const ch = channelById(id);
      const color = seriesColor(i);
      const py = (v: number) => {
        const n = Math.max(0, Math.min(1, (v - ch.min) / (ch.max - ch.min)));
        return pad.t + (1 - n) * (h - pad.t - pad.b);
      };
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const step = win / 240;
      let first = true;
      for (let t = t0; t <= now; t += step) {
        const x = px(t);
        const y = py(sample(id, t));
        if (first) {
          ctx.moveTo(x, y);
          first = false;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // current dot
      const cy = py(sample(id, now));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(w - pad.r, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();

      const readT = hoverX.current == null ? now : t0 + (hoverX.current / w) * (now - t0);
      readout.push(
        `${labelRef.current(id)}  ${sample(id, readT).toFixed(ch.decimals)} ${ch.unit}`,
      );
    });

    // crosshair
    if (hoverX.current != null) {
      ctx.strokeStyle = lineStrong;
      ctx.beginPath();
      ctx.moveTo(hoverX.current, pad.t);
      ctx.lineTo(hoverX.current, h - pad.b);
      ctx.stroke();
    }

    if (readoutRef.current) {
      const nowMs = performance.now();
      if (forceReadout || hoverX.current != null || nowMs - lastReadoutMsRef.current >= 250) {
        lastReadoutMsRef.current = nowMs;
        if (!timeFmtRef.current || timeFmtRef.current.locale !== localeRef.current) {
          timeFmtRef.current = {
            locale: localeRef.current,
            fmt: new Intl.DateTimeFormat(localeRef.current, {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false,
            }),
          };
        }
        const tstamp = timeFmtRef.current.fmt.format(new Date());
        readoutRef.current.textContent = `${tstamp}   ${readout.join("   ")}`;
      }
    }
  }, []);

  /**
   * Under reduced motion this used to keep stepping the 15-second window by
   * two seconds every two seconds, forever: the whole trace jumped sideways on
   * a timer, which is exactly the kind of unrequested, uncontrolled motion the
   * setting exists to stop, and no CSS clamp can reach it because it is a
   * canvas repaint rather than an animation. Now it draws one frozen window
   * and only redraws on interaction.
   */
  useEffect(() => {
    const c = clock.current;
    if (reduce || paused) {
      c.t = reduce ? 60 : c.t;
      draw();
      return;
    }
    if (!inView) {
      draw();
      return;
    }
    const loop = (ts: number) => {
      if (!c.last) c.last = ts;
      const dt = (ts - c.last) / 1000;
      c.last = ts;
      c.t += Math.min(dt, 0.1);
      draw();
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      c.last = 0;
    };
  }, [inView, reduce, paused, draw]);

  const running = inView && !reduce && !paused;

  return (
    <div ref={wrapRef} className="bezel bg-surface">
      <div className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-2.5 text-[length:var(--text-ui)]">
        {(Object.keys(PRESETS) as PresetId[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={preset === id}
            onClick={() => applyPreset(id)}
            className={cn(
              "min-h-9 border-b-2 px-1 font-medium transition-colors",
              preset === id
                ? "border-text-primary text-text-primary"
                : "border-transparent text-text-muted hover:text-text-primary",
            )}
          >
            {locale === "sv" ? PRESETS[id].sv : PRESETS[id].en}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <ToggleGroup.Root
          type="multiple"
          value={active}
          onValueChange={(v) => v.length && setActive(v as ChannelId[])}
          aria-label={tl("channels")}
          className="flex flex-wrap gap-1 text-[length:var(--text-meta)]"
        >
          {channels.map((c) => (
            <ToggleGroup.Item
              key={c.id}
              value={c.id}
              className="press inline-flex items-center gap-1.5 border border-line-strong px-2 py-1 text-text-secondary transition-colors hover:text-text-primary data-[state=on]:border-text-primary data-[state=on]:text-text-primary"
            >
              <span
                aria-hidden
                className="h-1.5 w-1.5 rounded-none"
                style={{
                  background: active.includes(c.id)
                    ? SERIES_COLORS[active.indexOf(c.id) % SERIES_COLORS.length]
                    : "var(--line-strong)",
                }}
              />
              {tl(`channelNames.${c.id}`)}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>

        <div className="flex items-center gap-3">
          <span className=" text-[length:var(--text-micro)] text-text-muted">
            {WINDOW_SEC}s
          </span>
          {/* WCAG 2.2.2: this trace scrolls continuously on its own. */}
          <button
            type="button"
            disabled={reduce}
            onClick={() => setPaused((p) => !p)}
            aria-label={paused || reduce ? tl("resumeAria") : tl("pauseAria")}
            className="press inline-flex h-8 items-center gap-1.5 border border-line-strong px-2.5 text-[length:var(--text-meta)] font-medium text-text-secondary transition-colors hover:bg-bg-secondary hover:text-text-primary disabled:opacity-50"
          >
            {paused || reduce ? (
              <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            {paused || reduce ? tl("resume") : tl("pause")}
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="block h-40 w-full cursor-crosshair outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset sm:h-48"
        role="img"
        aria-label={`${tl("chartAria", {
          sec: WINDOW_SEC,
          list: active.map((id) => tl(`channelNames.${id}`)).join(", "),
        })} ${tl("chartKeyboardHint")}`}
        onKeyDown={inspectByKey}
        onBlur={() => {
          hoverX.current = null;
          if (!running) draw();
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          hoverX.current = e.clientX - r.left;
          if (!running) draw();
        }}
        onPointerLeave={() => {
          hoverX.current = null;
          if (!running) draw();
        }}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          hoverX.current = e.clientX - r.left;
          if (reduce || !inView) draw();
        }}
      />

      <div
        ref={readoutRef}
        aria-live="off"
        className={cn(
          "border-t border-line px-4 py-2 font-mono text-[length:var(--text-micro)] tabular-nums text-text-secondary",
        )}
      />
      <div ref={liveRef} aria-live="polite" className="sr-only" />
      <p className="border-t border-line px-4 py-2 text-[length:var(--text-micro)] text-text-muted">
        {tl("footerNote")}
      </p>
    </div>
  );
}
