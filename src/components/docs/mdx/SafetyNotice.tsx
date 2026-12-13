import type { ReactNode } from "react";
import { ShieldAlert, ShieldCheck, Zap } from "lucide-react";
import type { Tone } from "./tone";

type Level = "read-only" | "adaptation" | "high-voltage";

const LEVEL: Record<
  Level,
  { tone: Tone; label: string; icon: typeof ShieldAlert }
> = {
  "read-only": {
    tone: "ok",
    label: "Read-only operation",
    icon: ShieldCheck,
  },
  adaptation: {
    tone: "warning",
    label: "Writes to the vehicle",
    icon: ShieldAlert,
  },
  "high-voltage": {
    tone: "error",
    label: "High-voltage safety",
    icon: Zap,
  },
};

/**
 * Spec Grammar safety notice: flat --studio fill, 2px semantic left edge,
 * explicit operation class header.
 */
export function SafetyNotice({
  level = "adaptation",
  title,
  children,
}: {
  level?: Level;
  title?: string;
  children: ReactNode;
}) {
  const { tone, label, icon: Icon } = LEVEL[level];
  return (
    <div role="note" className={`mx-note ${tone}`}>
      <Icon className="ico" strokeWidth={1.75} aria-hidden />
      <div>
        <p className="k">{title ?? label}</p>
        <div className="b">{children}</div>
      </div>
    </div>
  );
}
