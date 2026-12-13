/**
 * The homepage's one sample diagnostic session (creative-direction.md, "The
 * Session"). A tiny external store so the hero and the status line read the
 * same state. Every value it reports comes from the shared sample sets in
 * `demo-data.ts` and `scan-sim.ts`; nothing here is a vehicle reading.
 */
import { batteryDemo } from "./demo-data";
import { scanTotals, simEcus } from "./scan-sim";

export const SESSION_STEPS = ["find", "routing", "session", "battery", "faults"] as const;
export type SessionStep = (typeof SESSION_STEPS)[number];

/**
 * -1 = not connected; 0..4 = that step in flight; 5 = every step answered.
 * `lost` is set when the cable comes out: during a step (the step stays where
 * it failed) or after the session was up (`afterSecs` is how long it lasted).
 */
export type SessionState = {
  step: number;
  startedAt: number | null;
  lost?: { duringStep: number } | { afterSecs: number } | null;
};

/** Time each step stays in flight, ms. Five steps finish inside 5 s (WCAG 2.2.2). */
export const STEP_MS = [700, 520, 560, 1100, 900] as const;

export const SAMPLE = {
  model: "Polestar 2",
  soh: batteryDemo.soh.toFixed(1),
  packVoltage: batteryDemo.packVoltage.toFixed(1),
  modulesAnswered: simEcus.length,
  modulesTotal: simEcus.length,
  faults: scanTotals.faults,
  spreadMv: batteryDemo.cellDelta,
  tempMin: batteryDemo.tempMin.toFixed(1),
  tempMax: batteryDemo.tempMax.toFixed(1),
  cellGroups: batteryDemo.modules * batteryDemo.groupsPerModule,
} as const;

let state: SessionState = { step: -1, startedAt: null };
const listeners = new Set<() => void>();

export function getSession(): SessionState {
  return state;
}

export const SERVER_SESSION: SessionState = { step: -1, startedAt: null };

export function setSession(next: SessionState) {
  state = next;
  listeners.forEach((l) => l());
}

export function subscribeSession(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** True once a step's reading has landed. */
export const answered = (s: SessionState, step: SessionStep) =>
  s.step > SESSION_STEPS.indexOf(step);
