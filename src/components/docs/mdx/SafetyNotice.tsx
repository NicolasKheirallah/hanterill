import type { ReactNode } from "react";
import { ShieldAlert, ShieldCheck, Zap } from "lucide-react";
import { cn } from "@/lib/cn";
import { toneText, type Tone } from "./tone";

type Level = "read-only" | "adaptation" | "high-voltage";

const LEVEL: Record<
  Level,
  { tone: Tone; label: string; icon: typeof ShieldAlert; edge: string }
> = {
  "read-only": {
    tone: "ok",
    label: "Read-only operation",
    icon: ShieldCheck,
    edge: "border-l-status-ok",
  },
  adaptation: {
    tone: "warning",
    label: "Writes to the vehicle",
    icon: ShieldAlert,
    edge: "border-l-status-warning",
  },
  "high-voltage": {
    tone: "error",
    label: "High-voltage safety",
    icon: Zap,
    edge: "border-l-status-error",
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
  const { tone, label, icon: Icon, edge } = LEVEL[level];
  return (
    <div
      role="note"
      className={cn(
        "my-6 flex gap-3.5 border-l-2 bg-bg-secondary px-4 py-3.5 text-[14.5px] leading-relaxed text-text-primary",
        edge,
      )}
    >
      <Icon
        className={cn("mt-0.5 h-4 w-4 shrink-0", toneText[tone])}
        strokeWidth={1.75}
        aria-hidden
      />
      <div className="min-w-0">
        <p className={cn("text-[12.5px] font-medium", toneText[tone])}>{title ?? label}</p>
        <div className="mt-1 text-text-secondary [&_a]:underline [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0">
          {children}
        </div>
      </div>
    </div>
  );
}
