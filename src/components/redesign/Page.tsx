import type { CSSProperties, ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shot } from "@/components/ui/Shot";
import { LandingFx } from "./fx";
import { shotsFor, type ShotEntry } from "@/lib/shots";
import "./base.css";
import "./page.css";

/**
 * The page template for every redesigned interior page, generalised from
 * Battery health: a root that mounts the shared motion, a hero with its crumb,
 * titled sections, and the blocks those sections are built from. Styles are in
 * ./page.css, under `.hx.pg`.
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Reveal stagger index for a `.rv` block. */
export const stagger = (n: number) => ({ ["--i" as string]: n }) as CSSProperties;

/** The eight feature pages, in the order the features hub lists them. */
export const FEATURES = [
  { key: "battery", href: "/features/battery-health", docs: "/docs/battery-diagnostics" },
  { key: "diagnostics", href: "/features/vehicle-diagnostics", docs: "/docs/dtc-scanning" },
  { key: "live", href: "/features/live-data", docs: "/docs/live-telemetry" },
  { key: "systems", href: "/features/system-telemetry", docs: "/docs/subsystem-telemetry" },
  { key: "reports", href: "/features/inspection-reports", docs: "/docs/inspection-reports" },
  { key: "sessions", href: "/features/sessions-and-evidence", docs: "/docs/sessions-and-evidence" },
  { key: "service", href: "/features/service-functions", docs: "/docs/service-functions" },
  { key: "walkthrough", href: "/features/walkthrough", docs: "/docs/getting-started" },
] as const;
export type FeatureKey = (typeof FEATURES)[number]["key"];

export function RedesignPage({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`hx pg${className ? ` ${className}` : ""}`}>
      <LandingFx />
      {children}
    </div>
  );
}

export type Crumb = { href?: string; label: string };

export async function Hero({
  id = "top",
  crumbs,
  title,
  lede,
  tagline,
  solo,
  children,
}: {
  id?: string;
  crumbs?: Crumb[];
  title: string;
  lede?: ReactNode;
  tagline?: ReactNode[];
  /** No instrument follows the title: close the hero with its own padding. */
  solo?: boolean;
  children?: ReactNode;
}) {
  const t = await getTranslations("featureNav");
  return (
    <section className={`hero${solo ? " solo" : ""}`} id={id}>
      <div className="wrap">
        {crumbs?.length ? (
          <nav className="pg-crumb" aria-label={t("crumbLabel")}>
            {crumbs.map((c, k) => (
              <span key={k} style={{ display: "contents" }}>
                {k ? <span aria-hidden>/</span> : null}
                {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </span>
            ))}
          </nav>
        ) : null}
        <div className="pg-hero-top">
          <h1 className="pg-h1">{title}</h1>
          {lede ? <p className="lede">{lede}</p> : null}
        </div>
        {tagline?.length ? (
          <p className="pg-tagline">
            {tagline.map((x, k) => <span key={k}>{x}</span>)}
          </p>
        ) : null}
        {children ? <div className="pg-hero-body">{children}</div> : null}
      </div>
    </section>
  );
}

export function Sec({
  id,
  title,
  lead,
  children,
}: {
  id?: string;
  title?: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id}>
      <div className="wrap">
        {title ? (
          <div className="sec-head rv">
            <h2 className="sec">{title}</h2>
            {lead ? <p className="lede">{lead}</p> : <span />}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export type Note = { h: string; p: ReactNode };
export function Notes({ items }: { items: Note[] }) {
  return (
    <div className="pg-notes">
      {items.map((n, k) => (
        <div key={n.h} className="rv" style={stagger(k % 2)}>
          <h3>{n.h}</h3>
          <p>{n.p}</p>
        </div>
      ))}
    </div>
  );
}

export type Row = { n: string; d?: ReactNode; m?: ReactNode; lead?: boolean };
export function Ledger({ rows, one, label }: { rows: Row[]; one?: boolean; label?: string }) {
  return (
    <ul className={`pg-ledger rv${one ? " one" : ""}`} style={stagger(1)} aria-label={label}>
      {rows.map((r) => (
        <li key={r.n} className={r.lead ? "lead" : undefined}>
          <span className="n">{r.n}</span>
          {r.m ? <span className="m">{r.m}</span> : <span />}
          {r.d ? <span className="d">{r.d}</span> : null}
        </li>
      ))}
    </ul>
  );
}

export type More = { href: string; label: string; external?: boolean };
export function MoreLinks({ links }: { links: More[] }) {
  return (
    <p className="pg-more rv">
      {links.map((l) =>
        l.external ? (
          <a key={l.href} href={l.href} rel="noopener" target="_blank">
            {l.label} <span aria-hidden>↗</span>
          </a>
        ) : (
          <Link key={l.href} href={l.href}>
            {l.label} <span aria-hidden>→</span>
          </Link>
        ),
      )}
    </p>
  );
}

/** The app captures for one route, with the earlier-version note (D-005). */
export async function ShotStrip({ href, entries }: { href?: string; entries?: ShotEntry[] }) {
  const tShots = await getTranslations("shots");
  const tScreens = await getTranslations("landing.screens");
  const tNav = await getTranslations("featureNav");
  const list = entries ?? (href ? shotsFor(href) : []);
  if (!list.length) return null;
  return (
    <>
      <div className={`pg-shots n${Math.min(list.length, 4)} rv`} style={stagger(1)}>
        {list.map((s) => (
          <figure key={s.root}>
            <a
              href={`${BASE}${s.root}`}
              target="_blank"
              rel="noopener"
              aria-label={tNav("openShot", { title: tShots(s.labelKey) })}
            >
              <Shot
                root={s.root}
                alt={tScreens("alt", { title: tShots(s.labelKey) })}
                width={3456}
                height={2088}
                sizes={list.length === 1 ? "(min-width: 900px) 760px, 90vw" : "(min-width: 900px) 360px, 90vw"}
              />
            </a>
            <figcaption>
              <p className="t">{tShots(s.labelKey)}</p>
              <p className="d">{tShots(s.detailKey)}</p>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="small muted pg-shots-note" data-capture-note>{tScreens("captured")}</p>
    </>
  );
}

/** The next feature, the docs for this one, and the list of all eight. */
export async function FeatureNext({ current, docsLabel }: { current: FeatureKey; docsLabel: string }) {
  const tHub = await getTranslations("features.hub");
  const tNext = await getTranslations("featureNav");
  const k = FEATURES.findIndex((f) => f.key === current);
  const next = FEATURES[(k + 1) % FEATURES.length];
  return (
    <section id="next">
      <div className="wrap">
        <div className="pg-next">
          <div className="rv">
            <Link className="pg-go" href={next.href}>
              <span className="l">{k === FEATURES.length - 1 ? tNext("first") : tNext("next")}</span>
              <span className="t">{tHub(`${next.key}.title`)}<span aria-hidden>→</span></span>
              <p>{tHub(`${next.key}.body`)}</p>
            </Link>
            <Link className="pg-docs-l" href={FEATURES[k].docs}>{docsLabel} →</Link>
          </div>
          <div className="rv" style={stagger(1)}>
            <p className="label" style={{ marginBottom: 10 }}>{tNext("all")}</p>
            <ol className="pg-feat">
              {FEATURES.map((f, j) => (
                <li key={f.href}>
                  <Link href={f.href} aria-current={f.key === current ? "page" : undefined}>
                    <span className="i">{j + 1}</span>
                    <span>{tHub(`${f.key}.title`)}</span>
                    <span className="ch" aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
