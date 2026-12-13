/**
 * A damped spring in Apple's terms: `response` (seconds to settle, roughly)
 * and `damping` (1 = no overshoot). Substepped at 240 Hz so it stays stable
 * on slow frames. Springs start from where they are and keep their velocity,
 * so any motion built on them can be grabbed and redirected mid-flight.
 *
 * Use `damping: 1` for ordinary UI; go below 1 only when the user's own
 * gesture carried momentum (a throw, a flick).
 */
export class Spring {
  x: number;
  v = 0;
  t: number;
  private k = 0;
  private c = 0;

  constructor(x = 0, { response = 0.35, damping = 1 }: { response?: number; damping?: number } = {}) {
    this.x = x;
    this.t = x;
    this.tune(response, damping);
  }

  tune(response: number, damping: number) {
    const w = (2 * Math.PI) / response;
    this.k = w * w;
    this.c = 2 * damping * w;
    return this;
  }

  step(dt: number) {
    const n = Math.ceil(dt / (1 / 240));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = -this.k * (this.x - this.t) - this.c * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
  }

  get rest() {
    return Math.abs(this.x - this.t) < 0.005 && Math.abs(this.v) < 0.01;
  }

  snap(v: number) {
    this.x = this.t = v;
    this.v = 0;
  }
}

/** A ticker returns true while it still has something to move. */
export type Ticker = (dt: number, now: number) => boolean;

const tickers = new Set<Ticker>();
let raf = 0;
let last = 0;

function loop(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
  last = now;
  for (const t of [...tickers]) if (!t(dt, now)) tickers.delete(t);
  raf = tickers.size ? requestAnimationFrame(loop) : 0;
}

/**
 * One display-synced loop for the whole page. Pass the same function each
 * time: the set ignores a second `run` of a ticker that is already running.
 */
export function run(fn: Ticker) {
  tickers.add(fn);
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
}

export function stop(fn: Ticker) {
  tickers.delete(fn);
}
