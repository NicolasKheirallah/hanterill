"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy, Printer } from "lucide-react";
import type { DocHeading } from "@/lib/docs";
import { cn } from "@/lib/cn";

/**
 * Right-rail "On this page" tracker with a spring-sliding 2px ink marker,
 * plus workshop quick actions (Copy Markdown, Print / PDF).
 */
export function TableOfContents({
  headings,
  readMinutes,
  markdownTitle,
  markdownSummary,
  markdownBody,
}: {
  headings: DocHeading[];
  readMinutes?: number;
  markdownTitle?: string;
  markdownSummary?: string;
  markdownBody?: string;
}) {
  const t = useTranslations("docs");
  const [activeId, setActiveId] = useState<string | null>(headings[0]?.id ?? null);
  const currentActiveId = headings.some((h) => h.id === activeId)
    ? activeId
    : (headings[0]?.id ?? null);
  const [copiedMd, setCopiedMd] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const [marker, setMarker] = useState<{ top: number; height: number; visible: boolean }>({
    top: 0,
    height: 0,
    visible: false,
  });

  useEffect(() => {
    if (!headings.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-72px 0px -70% 0px", threshold: 0 },
    );
    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [headings]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !currentActiveId) return;
    const link = list.querySelector<HTMLAnchorElement>(
      `a[href="#${CSS.escape(currentActiveId)}"]`,
    );
    if (!link) return;
    const listRect = list.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    setMarker({
      top: linkRect.top - listRect.top,
      height: linkRect.height,
      visible: true,
    });
  }, [currentActiveId, headings]);

  function copyMarkdown() {
    const lines = [
      markdownTitle ? `# ${markdownTitle}` : "",
      markdownSummary ? `\n${markdownSummary}` : "",
      markdownBody ? `\n\n${markdownBody}` : "",
    ]
      .join("")
      .trim();
    if (!lines) return;
    navigator.clipboard
      ?.writeText(lines)
      .then(() => {
        setCopiedMd(true);
        window.setTimeout(() => setCopiedMd(false), 1800);
      })
      .catch(() => {
        // clipboard unavailable
      });
  }

  return (
    <div className="dt">
      {headings.length >= 2 ? (
        <nav aria-label={t("onThisPage")}>
          <p className="dt-l">{t("onThisPage")}</p>
          <ul ref={listRef} className="hx-rail">
            <span
              aria-hidden
              className="hx-rail-marker"
              style={{
                opacity: marker.visible ? 1 : 0,
                transform: `translateY(${marker.top}px) scaleY(${Math.max(1, marker.height)})`,
              }}
            />
            {headings.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  className={h.level === 3 ? "sub" : undefined}
                  aria-current={currentActiveId === h.id ? "true" : undefined}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <div className={cn("dt-tools", headings.length >= 2 && "ruled")}>
        {readMinutes ? <p>{t("minRead", { minutes: readMinutes })}</p> : null}
        {markdownBody ? (
          <button type="button" onClick={copyMarkdown}>
            {copiedMd ? <Check className="ico ok" strokeWidth={2} aria-hidden /> : <Copy className="ico" strokeWidth={1.75} aria-hidden />}
            <span>{copiedMd ? t("copiedMarkdown") : t("copyMarkdown")}</span>
          </button>
        ) : null}
        <button type="button" onClick={() => window.print()}>
          <Printer className="ico" strokeWidth={1.75} aria-hidden />
          <span>{t("printPage")}</span>
        </button>
      </div>
    </div>
  );
}
