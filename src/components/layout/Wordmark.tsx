import { cn } from "@/lib/cn";

/**
 * The "Hanterill" wordmark: the name in regular Instrument Sans, as the app's
 * header sets it (the desktop app's DESIGN.md, App shell). No brackets, no accent.
 * Callers set the size class.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-baseline font-normal tracking-[var(--track-display)] text-text-primary",
        className,
      )}
    >
      Hanterill
    </span>
  );
}
