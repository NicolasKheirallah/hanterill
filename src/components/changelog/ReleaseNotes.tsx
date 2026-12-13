import type { ReactNode } from "react";

/**
 * Renders the Markdown subset GitHub release bodies use - headings, flat
 * lists, paragraphs, bold, code spans and links - as React elements. Not a
 * general Markdown parser: it only ever sees our own release notes, and
 * building elements (never raw HTML) keeps the output safe by construction.
 */

type Block =
  | { kind: "heading"; level: 3 | 4; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "paragraph"; text: string };

const INLINE =
  /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))|(https?:\/\/[^\s)<>"]+)/g;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  INLINE.lastIndex = 0;
  while ((match = INLINE.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const [raw, code, bold, link, url] = match;
    const key = String(match.index);
    if (code) {
      out.push(<code key={key}>{code.slice(1, -1)}</code>);
    } else if (bold) {
      out.push(<strong key={key}>{bold.slice(2, -2)}</strong>);
    } else if (link) {
      const at = link.indexOf("](");
      out.push(
        <a key={key} href={link.slice(at + 2, -1)} target="_blank" rel="noreferrer">
          {link.slice(1, at)}
        </a>,
      );
    } else if (url) {
      const href = url.replace(/[.,;:!?"']+$|\)+$/, "");
      out.push(
        <a key={key} href={href} target="_blank" rel="noreferrer">
          {href}
        </a>,
      );
    }
    last = match.index + raw.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function blocks(body: string): Block[] {
  const cleaned = body
    .replace(/\r\n?/g, "\n")
    .replace(/<!--[\s\S]*?-->\n?/g, "")
    .trim();
  const out: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      out.push({ kind: "paragraph", text: paragraph.join(" ") });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list) {
      out.push({ kind: "list", ordered: list.ordered, items: list.items });
      list = null;
    }
  };

  for (const line of cleaned.split("\n")) {
    const text = line.trim();
    if (!text) {
      flushParagraph();
      // A blank line does not close a list: CHANGELOG entries separate their
      // items with one. The list closes when a heading arrives.
      continue;
    }
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(text);
    if (heading) {
      flushParagraph();
      flushList();
      out.push({
        kind: "heading",
        level: heading[1].length <= 2 ? 3 : 4,
        text: heading[2],
      });
      continue;
    }
    const bullet = /^[-*]\s+(.*)$/.exec(text);
    if (bullet) {
      flushParagraph();
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, items: [] };
      }
      list.items.push(bullet[1]);
      continue;
    }
    const ordered = /^\d+[.)]\s+(.*)$/.exec(text);
    if (ordered) {
      flushParagraph();
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, items: [] };
      }
      list.items.push(ordered[1]);
      continue;
    }
    if (list) {
      // Continuation of the previous item. CHANGELOG bullets wrap their
      // description onto indented lines; trimming the indent must not orphan
      // the description out of the bullet it belongs to.
      list.items[list.items.length - 1] += ` ${text}`;
      continue;
    }
    paragraph.push(text.replace(/^>\s?/, ""));
  }
  flushParagraph();
  flushList();
  return out;
}

/**
 * Renders a GitHub release body as React elements with the site's typography.
 *
 * This module existed but had no call sites: the changelog page had grown its
 * own inline renderer that stripped every marker character and flattened the
 * whole body into paragraphs, so `# Changelog` rendered as a literal hash, a
 * `[0.2.0] - 2026-09-13` line rendered as literal brackets, and bullet lists
 * rendered as em-dash-prefixed lines at 13px. This one handles code spans,
 * bold, links and autolinks, and emits real headings and lists.
 */
/** Renders one block. Extracted so the head and the clamped tail share it. */
function renderBlock(block: Block, key: number): ReactNode {
  if (block.kind === "heading") {
    const Tag = block.level === 3 ? "h3" : "h4";
    return <Tag key={key}>{inline(block.text)}</Tag>;
  }
  if (block.kind === "list") {
    const Tag = block.ordered ? "ol" : "ul";
    return (
      <Tag key={key}>
        {block.items.map((item, j) => (
          <li key={j}>{inline(item)}</li>
        ))}
      </Tag>
    );
  }
  return <p key={key}>{inline(block.text)}</p>;
}

/**
 * Leading headings that only restate the row above them - `# Changelog`,
 * `# Hanterill 0.2.2`, `## [0.2.1] - 2026-09-19` - are dropped, so a release
 * body does not repeat the version and date the changelog row already shows.
 */
function isVersionHeading(block: Block): boolean {
  if (block.kind !== "heading") return false;
  const text = block.text.trim();
  return (
    /^changelog$/i.test(text) ||
    /^(?:hanterill\s+)?\[?v?\d+\.\d+.*$/i.test(text)
  );
}

/**
 * One-line plain-text summary of a release body: the first real paragraph,
 * inline markers stripped. Drives the collapsed changelog rows and the RSS
 * descriptions.
 */
export function releaseSummary(body: string, limit = 160): string {
  const first = blocks(body).find(
    (b) => b.kind === "paragraph" && b.text.trim().length > 0,
  );
  if (!first || first.kind !== "paragraph") return "";
  const plain = first.text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= limit) return plain;
  const cut = plain.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return (space > limit * 0.6 ? cut.slice(0, space) : cut).replace(/[.,;:]$/, "") + "…";
}

/**
 * `limit` clamps how many blocks render before the rest folds behind a
 * disclosure. A single release body can be the whole CHANGELOG.md - the 0.2.0
 * notes alone ran to 19,500px - so the list page shows the top of each release
 * and keeps the remainder one click away rather than one scroll away.
 */
export function ReleaseNotes({
  body,
  limit,
  moreLabel,
  rest,
}: {
  body: string;
  limit?: number;
  moreLabel?: string;
  /** When set, blocks past `limit` are not rendered; this link stands in for them. */
  rest?: { href: string; label: string };
}) {
  const parsed = blocks(body);
  // Only the leading run of version headings is dropped; the same heading
  // shape deeper in the body is content and stays.
  let start = 0;
  while (start < parsed.length && isVersionHeading(parsed[start])) start += 1;
  // Headings sit under the release's h2: whatever level the notes open on
  // becomes h3, so a body that starts at ### never skips a level.
  const top = Math.min(4, ...parsed.slice(start).flatMap((b) => (b.kind === "heading" ? [b.level] : [])));
  const all = parsed
    .slice(start)
    .map((b) => (b.kind === "heading" && top === 4 ? { ...b, level: 3 as const } : b));
  const head = limit ? all.slice(0, limit) : all;
  const tail = limit ? all.slice(limit) : [];

  return (
    <div className="cl-notes">
      {head.map(renderBlock)}
      {tail.length && rest ? (
        <a className="cl-rest" href={rest.href} target="_blank" rel="noreferrer">
          {rest.label} <span aria-hidden>↗</span>
        </a>
      ) : tail.length ? (
        <details className="cl-more">
          <summary>{moreLabel ?? `Show ${tail.length} more`}</summary>
          <div>{tail.map((b, i) => renderBlock(b, 1000 + i))}</div>
        </details>
      ) : null}
    </div>
  );
}
