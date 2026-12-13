"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ChoiceRow, RM, cssVar } from "@/components/redesign/fx";

type Role = "all" | "owner" | "buyer" | "tech";

export type HubItem = {
  href: string;
  title: string;
  body: string;
  roles: Exclude<Role, "all">[];
  tag: string;
};

export function FeatureFilterHub({ items }: { items: HubItem[] }) {
  const locale = useLocale();
  const sv = locale === "sv";
  const [role, setRole] = useState<Role>("all");
  const listRef = useRef<HTMLOListElement>(null);
  const beforeTops = useRef<Map<string, number> | null>(null);

  const pick = (next: Role) => {
    const els = [...(listRef.current?.querySelectorAll<HTMLElement>("li[data-href]") ?? [])];
    beforeTops.current = new Map(els.map((el) => [el.dataset.href ?? "", el.getBoundingClientRect().top]));
    setRole(next);
  };

  useLayoutEffect(() => {
    const before = beforeTops.current;
    beforeTops.current = null;
    if (!before || RM() || !listRef.current) return;
    const dur = parseInt(cssVar(listRef.current, "--spring-dur")) || 550;
    const ease = cssVar(listRef.current, "--spring") || "ease";
    const els = [...listRef.current.querySelectorAll<HTMLElement>("li[data-href]")];
    els.forEach((el, idx) => {
      const key = el.dataset.href ?? "";
      const prev = before.get(key);
      const now = el.getBoundingClientRect().top;
      if (prev === undefined) {
        el.animate(
          [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
          { duration: dur, easing: ease, delay: idx * 25 },
        );
      } else if (Math.abs(prev - now) > 1) {
        el.animate(
          [{ transform: `translateY(${prev - now}px)` }, { transform: "none" }],
          { duration: dur, easing: ease, delay: idx * 20 },
        );
      }
    });
  }, [role]);

  const visible = role === "all" ? items : items.filter((it) => it.roles.includes(role));

  return (
    <div>
      <ChoiceRow<Role>
        label={sv ? "Filtrera efter användning" : "Filter by workflow"}
        value={role}
        onChange={pick}
        options={[
          { id: "all", label: sv ? "Alla funktioner" : "All capabilities" },
          { id: "buyer", label: sv ? "Begagnatköp" : "Used-EV buyers" },
          { id: "owner", label: sv ? "Fordonsägare" : "Owners" },
          { id: "tech", label: sv ? "Tekniker & DoIP" : "Technicians" },
        ]}
      />

      <ol ref={listRef} className="pg-feat" style={{ marginTop: 28 }} aria-live="polite">
        {visible.map((f, idx) => (
          <li key={f.href} data-href={f.href}>
            <Link
              href={f.href}
              style={{
                gridTemplateColumns: "36px minmax(0, 1fr) auto 24px",
                padding: "24px 0",
                alignItems: "baseline",
              }}
            >
              <span className="i">{String(idx + 1).padStart(2, "0")}</span>
              <span>
                <span style={{ display: "block", fontSize: 24, letterSpacing: "var(--track-display)", color: "var(--ink)" }}>
                  {f.title}
                </span>
                <span style={{ display: "block", marginTop: 6, fontSize: 15, color: "var(--muted)", maxWidth: "60ch" }}>
                  {f.body}
                </span>
              </span>
              <span className="mono small muted" style={{ marginRight: 12 }}>{f.tag}</span>
              <span className="ch" aria-hidden style={{ color: "var(--ink)" }}>→</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
