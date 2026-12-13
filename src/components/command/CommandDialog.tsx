"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Command } from "cmdk";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { ecus } from "@/lib/ecus";
import { glossaryEntries } from "@/lib/glossary";
import { vehicleAnchor, vehicles } from "@/lib/vehicles";
import { cn } from "@/lib/cn";

const COMMON_DIDS: [string, string][] = [
  ["0x496D", "Battery state of health (BECM)"],
  ["0xF190", "VIN (Vehicle Identification Number)"],
  ["0xF18C", "ECU serial number"],
  ["0xF191", "Vehicle hardware number"],
  ["0xF194", "Supplier software number"],
  ["0xF195", "Supplier software version"],
];

function highlightMatch(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="hx-cmd-mark">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

/**
 * The palette itself. Split from SiteCommand so cmdk, the vehicle and ECU
 * lists and the docs index load the first time someone reaches for search,
 * not with every page.
 */

type Entry = { group: string; label: string; sub?: string; text?: string; href: string };

type DocsIndex = {
  entries: {
    slug: string;
    title: string;
    summary: string;
    text: string;
    titleSv?: string;
    summarySv?: string;
    textSv?: string;
    headings: { text: string; id: string }[];
    headingsSv?: { text: string; id: string }[];
  }[];
};

export default function CommandDialog({
  initial,
  onClose,
}: {
  initial: string;
  onClose: () => void;
}) {
  const t = useTranslations("command");
  const tn = useTranslations("nav");
  const tf = useTranslations("footer.links");
  const tfeatures = useTranslations("features");
  const tp = useTranslations("platforms");
  const tdoc = useTranslations("docs");
  const locale = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState(initial);
  const [shown, setShown] = useState(false);
  const [docsIndex, setDocsIndex] = useState<DocsIndex | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const docsRequested = useRef(false);

  // The prebuild index; loaded once, then kept. A failed load leaves the
  // palette working with pages, vehicles and ECU codes.
  useEffect(() => {
    if (docsRequested.current) return;
    docsRequested.current = true;
    const loader =
      locale === "en"
        ? import("@/lib/generated/docs-index.en.json")
        : import("@/lib/generated/docs-index.json");
    loader
      .then((m) => setDocsIndex(m.default as DocsIndex))
      .catch(() => setDocsIndex({ entries: [] }));
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, [locale]);
  const closeDialog = onClose;

  const entries = useMemo<Entry[]>(() => {
    const groups = {
      pages: t("groupPages"),
      features: t("groupFeatures"),
      vehicles: t("groupVehicles"),
      ecus: t("groupEcus"),
      glossary: t("groupGlossary"),
      docs: tdoc("eyebrow"),
    };
    const out: Entry[] = [
      { group: groups.pages, label: t("homePage"), href: "/" },
      { group: groups.pages, label: tn("features"), href: "/features" },
      { group: groups.pages, label: tn("vehicles"), href: "/vehicles", text: t("vehiclesHint") },
      { group: groups.pages, label: tf("sandbox"), href: "/sandbox" },
      { group: groups.pages, label: tf("inspect"), href: "/inspect" },
      { group: groups.pages, label: tf("dtc"), href: "/dtc" },
      { group: groups.pages, label: tf("adapters"), href: "/adapters" },
      { group: groups.pages, label: tf("compare"), href: "/compare" },
      { group: groups.pages, label: tf("roadmap"), href: "/roadmap" },
      { group: groups.pages, label: tn("network"), href: "/network", text: t("networkHint") },
      { group: groups.pages, label: tf("download"), href: "/download" },
      { group: groups.pages, label: tf("changelog"), href: "/changelog", text: t("changelogHint") },
      { group: groups.pages, label: tn("screenshots"), href: "/screenshots" },
      { group: groups.pages, label: tdoc("eyebrow"), href: "/docs" },
      { group: groups.pages, label: tn("safety"), href: "/safety" },
      { group: groups.pages, label: tf("privacy"), href: "/privacy" },
      { group: groups.pages, label: tf("about"), href: "/about" },
      { group: groups.pages, label: tn("projects"), href: "/projects" },
      ...[
        ["/features/battery-health", tfeatures("batteryCta")],
        ["/features/vehicle-diagnostics", tfeatures("scanCta")],
        ["/features/live-data", tfeatures("liveCta")],
        ["/features/system-telemetry", tfeatures("systemsCta")],
        ["/features/inspection-reports", tfeatures("reportsCta")],
        ["/features/sessions-and-evidence", tfeatures("evidenceCta")],
        ["/features/service-functions", tfeatures("serviceCta")],
      ].map(([href, label]) => ({ group: groups.features, label, href })),
      ...vehicles.map((v) => ({
        group: groups.vehicles,
        label: `${v.manufacturer} ${v.model}`,
        sub: `${v.platform} · ${tp(`status.${v.status}`)}`,
        text: v.note ?? "",
        href: `/vehicles#${vehicleAnchor(v)}`,
      })),
      ...ecus.map((e) => ({
        group: groups.ecus,
        label: e.code,
        sub: `${e.address} · ${e.name}`,
        text: `${e.code} ${e.address} ${e.name} ${e.partNumber ?? ""}`,
        href: `/docs/ecu-reference#${e.domain}`,
      })),
      ...COMMON_DIDS.map(([id, desc]) => ({
        group: groups.glossary,
        label: id,
        sub: desc,
        text: `${id} ${desc} did identifier`,
        href: "/docs/did-catalogue",
      })),
      ...glossaryEntries(locale).map((g) => ({
        group: groups.glossary,
        label: g.term,
        sub: g.full,
        text: `${g.term} ${g.full} ${g.meaning}`,
        href: g.doc ? `/docs/${g.doc}` : "/docs/glossary",
      })),
      // Docs in the reader's language: a Swedish reader gets Swedish titles,
      // summaries and headings. The searchable body concatenates both texts so
      // a Swedish query for "vilström" and an English one for "quiescent"
      // both land. Titles fall back to English for docs without a translation.
      ...(docsIndex?.entries.flatMap((d) => {
        const sv = locale === "sv";
        const title = (sv && d.titleSv) || d.title;
        const summary = (sv && d.summarySv) || d.summary;
        const text = sv ? `${d.textSv ?? ""} ${d.text}`.trim() : d.text;
        const headings = (sv && d.headingsSv?.length ? d.headingsSv : d.headings) ?? [];
        return [
          {
            group: groups.docs,
            label: title,
            sub: summary,
            text,
            href: `/docs/${d.slug}`,
          },
          ...headings.map((h) => ({
            group: groups.docs,
            label: h.text,
            sub: title,
            text: "",
            href: `/docs/${d.slug}#${h.id}`,
          })),
        ];
      }) ?? []),
    ];
    return out;
  }, [t, tn, tf, tfeatures, tp, tdoc, docsIndex, locale]);

  const hits = useMemo<Entry[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.filter((e) => e.group === entries[0].group).slice(0, 10);
    const scored: [number, Entry][] = [];
    for (const e of entries) {
      const label = e.label.toLowerCase();
      const sub = (e.sub ?? "").toLowerCase();
      const text = (e.text ?? "").toLowerCase();
      let score = -1;
      if (label.startsWith(q)) score = 0;
      else if (label.includes(q)) score = 1;
      else if (sub.includes(q)) score = 2;
      else if (text.includes(q)) score = 3;
      if (score >= 0) scored.push([score, e]);
    }
    scored.sort((a, b) => a[0] - b[0]);
    return scored.slice(0, 24).map(([, e]) => e);
  }, [query, entries]);

  // Escape anywhere closes; Tab is trapped inside the dialog.
  //
  // The trap used to compare `document.activeElement` against the last node
  // matching `[role="option"]`. cmdk renders those as plain divs with no
  // tabindex, so they are never the active element and the comparison never
  // fired - forward Tab walked out of an `aria-modal` surface into the page
  // behind it. Only elements with tabIndex >= 0 can actually take focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDialog();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const nodes = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>('input, button, [role="option"], a[href]'),
      ).filter((n) => n.tabIndex >= 0 && !n.hasAttribute("disabled") && n.offsetParent !== null);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeDialog]);

  function goto(entry: Entry) {
    closeDialog();
    const [path, hash] = entry.href.split("#");
    router.push(hash ? `${path}#${hash}` : entry.href);
  }

  const grouped = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, Entry[]>();
    for (const h of hits) {
      if (!map.has(h.group)) {
        map.set(h.group, []);
        order.push(h.group);
      }
      map.get(h.group)!.push(h);
    }
    return order.map((g) => [g, map.get(g)!] as const);
  }, [hits]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("label")}
      data-material
      className={cn(
        "fixed inset-0 z-[80] flex items-start justify-center bg-black/30 p-4 pt-[12vh] transition-opacity duration-150 ease-out motion-reduce:transition-none",
        shown ? "opacity-100" : "opacity-0",
      )}
      onClick={closeDialog}
    >
    <Command
      label={t("label")}
      shouldFilter={false}
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-[34rem] overflow-hidden border border-line-strong bg-surface "
    >
      <div className="flex items-center gap-2 border-b border-line px-3 focus-within:border-accent">
        <Search className="h-4 w-4 shrink-0 text-text-muted" strokeWidth={1.75} />
        <Command.Input
          autoFocus
          value={query}
          onValueChange={setQuery}
          placeholder={t("placeholder")}
          className="h-11 flex-1 bg-transparent text-[length:var(--text-body)] text-text-primary outline-none placeholder:text-text-muted"
        />
        <kbd className="border border-line px-1 py-0.5 font-mono text-[length:var(--text-micro)] text-text-muted">
          Esc
        </kbd>
      </div>
      <Command.List className="max-h-[52vh] overflow-y-auto p-1.5">
        <Command.Empty className="px-3 py-6 text-center text-[length:var(--text-ui)] text-text-muted">
          {t("noResults")}
        </Command.Empty>
        {grouped.map(([group, items]) => (
          <Command.Group key={group} heading={group}>
            {items.map((hit, n) => (
              <Command.Item
                key={`${hit.href}-${n}`}
                value={`${hit.href}|${hit.label}|${n}`}
                onSelect={() => goto(hit)}
                className={cn(
                  "flex cursor-pointer items-baseline justify-between gap-3 border-l-2 border-transparent px-3 py-2",
                  "data-[selected=true]:border-l-text-primary data-[selected=true]:bg-bg-secondary",
                )}
              >
                <span className="truncate text-[length:var(--text-ui)] text-text-primary">
                  {highlightMatch(hit.label, query)}
                </span>
                {hit.sub ? (
                  <span className="hidden shrink-0 text-[length:var(--text-micro)] text-text-muted sm:block">
                    {highlightMatch(hit.sub, query)}
                  </span>
                ) : null}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
      <div className="border-t border-line px-3 py-2 text-[length:var(--text-micro)] text-text-muted">
        {t("hint")}
      </div>
    </Command>
    </div>
  );
}
