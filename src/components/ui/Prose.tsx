import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Long-form documentation text column aligned to Spec Grammar.
 * Tokenised for light/dark themes, hairline-ruled ordered procedures,
 * square list markers, and clean inline code contrast.
 */
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "min-w-0 max-w-[var(--measure)] text-[16.5px] leading-[1.66] tracking-[-0.011em] text-text-secondary",
        "[&_h2]:mt-14 [&_h2]:mb-4 [&_h2]:border-t [&_h2]:border-line [&_h2]:pt-8 [&_h2]:font-[family-name:var(--font-display)] [&_h2]:text-[1.75rem] [&_h2]:leading-[1.15] [&_h2]:tracking-[var(--track-display)] [&_h2]:font-normal [&_h2]:text-text-primary [&_h2]:scroll-mt-24 [&_h2:first-child]:mt-0 [&_h2:first-child]:border-0 [&_h2:first-child]:pt-0",
        "[&_h3]:mt-9 [&_h3]:mb-2.5 [&_h3]:font-[family-name:var(--font-display)] [&_h3]:text-[1.3125rem] [&_h3]:leading-[1.2] [&_h3]:tracking-[var(--track-display)] [&_h3]:font-normal [&_h3]:text-text-primary [&_h3]:scroll-mt-24",
        "[&_p]:my-4 [&_ul]:my-4 [&_ol]:my-4",
        "[&_ul]:list-disc [&_ul]:pl-5 [&_ul>li]:my-1.5 [&_ul>li]:marker:text-text-muted",
        "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol>li]:my-2 [&_ol>li]:marker:font-mono [&_ol>li]:marker:text-[13px] [&_ol>li]:marker:text-text-muted",
        "[&_a]:text-text-primary [&_a]:underline [&_a]:decoration-line-strong [&_a]:decoration-1 [&_a]:underline-offset-[3px] [&_a]:transition-colors [&_a:hover]:decoration-text-primary",
        "[&_strong]:font-medium [&_strong]:text-text-primary",
        "[&_code]:border [&_code]:border-line [&_code]:bg-bg-secondary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.86em] [&_code]:tracking-normal [&_code]:text-text-primary",
        "[&_pre]:my-5 [&_pre]:overflow-x-auto [&_pre]:border [&_pre]:border-line [&_pre]:bg-surface [&_pre]:p-4 [&_pre_code]:border-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
        "[&_table]:my-5 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[14px]",
        "[&_th]:border-b [&_th]:border-line-strong [&_th]:py-2.5 [&_th]:pr-4 [&_th]:text-left [&_th]:font-medium [&_th]:text-text-primary",
        "[&_td]:border-b [&_td]:border-line [&_td]:py-2.5 [&_td]:pr-4 [&_td]:align-top",
        "[&_blockquote]:my-5 [&_blockquote]:border-l-2 [&_blockquote]:border-text-primary [&_blockquote]:bg-bg-secondary [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:text-text-primary",
        "[&_hr]:my-10 [&_hr]:border-line",
        className,
      )}
    >
      {children}
    </div>
  );
}
