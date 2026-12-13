import type { ReactNode } from "react";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";

type CalloutKind = "note" | "caution" | "warning";

const KIND: Record<
  CalloutKind,
  { icon: typeof Info; label: string; edge: string; tagColor: string }
> = {
  note: {
    icon: Info,
    label: "Note",
    edge: "border-l-text-muted",
    tagColor: "text-text-muted",
  },
  caution: {
    icon: AlertTriangle,
    label: "Caution",
    edge: "border-l-status-warning",
    tagColor: "text-status-warning",
  },
  warning: {
    icon: ShieldAlert,
    label: "Warning",
    edge: "border-l-status-error",
    tagColor: "text-status-error",
  },
};

/**
 * Spec Grammar callout: flat --studio surface, 2px semantic left edge.
 */
export function Callout({
  kind = "note",
  title,
  children,
}: {
  kind?: CalloutKind;
  title?: string;
  children: ReactNode;
}) {
  const { icon: Icon, label, edge, tagColor } = KIND[kind];
  return (
    <div
      className={cn(
        "my-6 flex gap-3.5 border-l-2 bg-bg-secondary px-4 py-3.5 text-[14.5px] leading-relaxed text-text-secondary",
        edge,
      )}
    >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tagColor)} strokeWidth={1.75} aria-hidden />
      <div className="min-w-0">
        <p className={cn("text-[12.5px] font-medium", tagColor)}>{title ?? label}</p>
        <div className="mt-1 [&_a]:underline [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0">
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Key/value reference data (identifiers, part numbers).
 * Hairline-ruled definition list aligned to Spec Grammar.
 */
export function SpecList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="my-6 divide-y divide-line border-y border-line">
      {rows.map(([term, def]) => (
        <div
          key={term}
          className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[minmax(9rem,210px)_1fr] sm:gap-6"
        >
          <dt className="font-mono text-[13.5px] font-medium text-text-primary">{term}</dt>
          <dd className="text-[14px] text-text-secondary">{def}</dd>
        </div>
      ))}
    </dl>
  );
}
