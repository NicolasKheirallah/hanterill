"use client";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";

export type ProofCard = { tag: string; h: string; p: string; link: string; href: string };

const UDS_PACKETS = [
  { tx: "TX 0x7E4 · 02 22 DD 02", rx: "RX 0x7EC · 05 62 DD 02 24 CC → 94.2 % SoH" },
  { tx: "TX 0x7E4 · 02 22 48 03", rx: "RX 0x7EC · 05 62 48 03 00 0B → 11 mV spread" },
  { tx: "TX 0x7DF · 03 19 02 FF", rx: "RX 0x7E8 · 36 / 49 ECUs · CEM 0x1001 · 1.8 s" },
] as const;

/**
 * Sticky split-screen diagnostic proof on the homepage. As the visitor scrolls
 * past Card 01 (Workbench), Card 02 (Inspection) and Card 03 (Network), the
 * sticky left UDS Frame Monitor highlights the matching TX/RX exchange in live amber.
 */
export function ProofSection({
  eyebrow,
  title,
  lede,
  ctaWorkbench,
  ctaInspect,
  cards,
}: {
  eyebrow: string;
  title: string;
  lede: string;
  ctaWorkbench: string;
  ctaInspect: string;
  cards: ProofCard[];
}) {
  const [active, setActive] = useState(0);
  const stackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = stackRef.current;
    if (!root) return;
    const els = [...root.querySelectorAll<HTMLElement>("[data-proof-idx]")];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const idx = Number((e.target as HTMLElement).dataset.proofIdx);
            if (!Number.isNaN(idx)) setActive(idx);
          }
        }
      },
      { rootMargin: "-30% 0px -45% 0px", threshold: 0.1 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="sticky-split">
      <div className="sticky-pane">
        <p className="mono small muted">{eyebrow}</p>
        <h2 className="sec" style={{ marginTop: 12 }}>{title}</h2>
        <p className="lede" style={{ marginTop: 14 }}>{lede}</p>
        <div style={{ marginTop: 24, display: "grid", gap: 8 }}>
          {UDS_PACKETS.map((pkt, idx) => {
            const on = idx === active;
            return (
              <div
                key={pkt.tx}
                style={{
                  background: "var(--studio)",
                  padding: "12px 16px",
                  borderLeft: `2px solid ${on ? "var(--live)" : "var(--hair)"}`,
                  opacity: on ? 1 : 0.45,
                  transition: "opacity 220ms var(--ease), border-color 220ms var(--ease)",
                }}
              >
                <p className="mono small" style={{ color: "var(--ink)" }}>{pkt.tx}</p>
                <p className="mono small muted" style={{ marginTop: 3 }}>{pkt.rx}</p>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}>
          <Link className="btn primary" href="/sandbox">{ctaWorkbench}</Link>
          <Link className="btn secondary" href="/inspect">{ctaInspect}</Link>
        </div>
      </div>

      <div className="proof-stack" ref={stackRef}>
        {cards.map((c, idx) => (
          <div
            className="proof-card rv"
            data-proof-idx={idx}
            style={{
              ["--i" as string]: idx,
              borderTopColor: idx === active ? "var(--ink)" : "var(--hair-strong)",
              transition: "border-color 220ms var(--ease)",
            }}
            key={c.tag}
          >
            <p className="mono small muted">{c.tag}</p>
            <h3 style={{ marginTop: 8 }}>{c.h}</h3>
            <p className="muted" style={{ marginTop: 10, fontSize: 17, lineHeight: 1.55 }}>{c.p}</p>
            <p style={{ marginTop: 14 }}><Link href={c.href} style={{ fontWeight: 500 }}>{c.link} →</Link></p>
          </div>
        ))}
      </div>
    </div>
  );
}
