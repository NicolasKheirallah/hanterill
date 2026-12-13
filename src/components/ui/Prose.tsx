import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import "./prose.css";

/** The long-form text column for docs and other written pages. */
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("prose-hx", className)}>{children}</div>;
}
