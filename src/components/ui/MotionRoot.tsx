"use client";
import type { ReactNode } from "react";
import { LazyMotion, domAnimation } from "motion/react";

/**
 * Lightweight LazyMotion boundary using `domAnimation` (~15 KB vs full ~135 KB
 * `motion` bundle). Wrap any subtree using `m.*` components.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      {children}
    </LazyMotion>
  );
}
