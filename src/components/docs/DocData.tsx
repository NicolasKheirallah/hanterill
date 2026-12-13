import type { ReactNode } from "react";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react";

type CalloutKind = "note" | "caution" | "warning";

const KIND: Record<CalloutKind, { icon: typeof Info; label: string }> = {
  note: { icon: Info, label: "Note" },
  caution: { icon: AlertTriangle, label: "Caution" },
  warning: { icon: ShieldAlert, label: "Warning" },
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
  const { icon: Icon, label } = KIND[kind];
  return (
    <div className={`mx-note ${kind}`}>
      <Icon className="ico" strokeWidth={1.75} aria-hidden />
      <div>
        <p className="k">{title ?? label}</p>
        <div className="b">{children}</div>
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
    <dl className="mx-spec">
      {rows.map(([term, def]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{def}</dd>
        </div>
      ))}
    </dl>
  );
}
