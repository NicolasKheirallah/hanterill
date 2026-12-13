/**
 * The homepage cable rig: a laptop, a loose ENET cable and the car's OBD-II
 * port, face on. The cable is Verlet-integrated; the plug can be grabbed (with
 * the grab offset kept), thrown (the release velocity goes into the rope) and
 * seated (a spring that starts from the plug's own velocity, pulled in by a
 * magnet near the port). Plain canvas, no React: the component owns the DOM
 * and the session; this file only draws and handles the pointer.
 *
 * Pin roles follow ISO 13400-4 option 1 for DoIP (Ethernet on 3, 11, 12, 13,
 * activation on 8) plus power, ground and CAN. No maker marks or logos.
 */
import { Spring, run, stop } from "@/lib/spring";

export type RigPhase = "idle" | "busy" | "done" | "lost";

export type RigLabels = {
  computer: string;
  port: string;
  dragHere: string;
  ethernetPins: string;
  pins: Record<number, string>;
};

type Pt = { x: number; y: number; px: number; py: number };

const N = 30;
const ROLE: Record<number, "eth" | "act" | "pwr" | "gnd" | "can"> = {
  3: "eth", 11: "eth", 12: "eth", 13: "eth", 8: "act", 16: "pwr", 4: "gnd", 5: "gnd", 6: "can", 14: "can",
};
// side: which column; lv: distance from the body, so leaders never cross
const LABEL_POS = [
  { n: 4, side: -1, lv: 1 }, { n: 3, side: -1, lv: 0 },
  { n: 5, side: 1, lv: 2 }, { n: 6, side: 1, lv: 1 }, { n: 8, side: 1, lv: 0 },
  { n: 12, side: -1, lv: 1 }, { n: 11, side: -1, lv: 0 },
  { n: 13, side: 1, lv: 2 }, { n: 14, side: 1, lv: 1 }, { n: 16, side: 1, lv: 0 },
];

export class CableRig {
  private ctx: CanvasRenderingContext2D;
  private W = 0;
  private H = 0;
  private P: Pt[] = Array.from({ length: N }, () => ({ x: 0, y: 0, px: 0, py: 0 }));
  private seg = 10;
  private anchor = { x: 0, y: 0 };
  private target = { x: 0, y: 0 };
  private socket = { cx: 0, cy: 0, w: 0, h: 0, k: 1, labels: true };
  private laptop = { x: 0, y: 0, w: 0, h: 0 };
  private plugGeo = { w: 0, h: 0, boot: 0, cx: 0 };
  private PLUG = 72;
  private K = 1;
  private mode: "free" | "drag" | "seat" | "seated" = "free";
  private sx = new Spring(0, { response: 0.32, damping: 0.72 });
  private sy = new Spring(0, { response: 0.32, damping: 0.72 });
  private grab = { dx: 0, dy: 0 };
  private hist: { x: number; y: number; t: number }[] = [];
  private pointer = { x: 0, y: 0, t: 0 };
  private hover = false;
  private plugAngle = 0;
  private packets: { t: number; s: number; dir: number }[] = [];
  private col: Record<string, string> = {};
  private hintOn = false;
  private quiet = 0;
  private ro: ResizeObserver;
  private disposers: (() => void)[] = [];

  constructor(
    private cv: HTMLCanvasElement,
    private labels: RigLabels,
    private session: () => { phase: RigPhase; progress: number; soh: string },
    private reduce: () => boolean,
    private on: { seat: () => void; unseat: () => void; touch: () => void },
  ) {
    this.ctx = cv.getContext("2d")!;
    this.colors();
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(cv);
    this.bindInput();
  }

  dispose() {
    this.ro.disconnect();
    stop(this.tick);
    this.disposers.forEach((d) => d());
  }

  /* ---------- public ---------- */
  get free() { return this.mode === "free"; }
  get seated() { return this.mode === "seated" || this.mode === "seat"; }
  wake = () => run(this.tick);
  redraw() { this.colors(); this.draw(); }
  hint(on: boolean) { this.hintOn = on; this.draw(); }
  packet(dir: number) {
    if (this.reduce()) return;
    this.packets.push({ t: 0, s: 1.6 + Math.random() * 0.6, dir });
    this.wake();
  }
  /** Keyboard and button path. `slow` seats it at a calmer pace, for the self-running sample. */
  seat(slow = false) { this.seatFrom({ vx: 0, vy: 0 }, slow); }
  unplug() {
    if (!this.seated) return;
    this.on.unseat();
    this.mode = "free";
    const e = this.end;
    e.px = e.x + 9;
    e.py = e.y + 4;
    this.wake();
  }
  /** The plug hops twice, so it reads as something you can pick up. */
  nudge() {
    if (this.mode !== "free" || this.reduce()) return;
    const hop = (k: number) => {
      if (this.mode !== "free") return;
      for (let i = N - 6; i < N; i++) {
        const p = this.P[i];
        p.py = p.y + 11 * ((i - (N - 6)) / 5) * k;
      }
      this.wake();
    };
    hop(1);
    const id = window.setTimeout(() => hop(0.7), 420);
    this.disposers.push(() => window.clearTimeout(id));
  }

  /* ---------- layout and physics ---------- */
  private colors() {
    const s = getComputedStyle(document.documentElement);
    const v = (n: string) => s.getPropertyValue(n).trim();
    this.col = {
      ink: v("--ink"), muted: v("--muted"), hair: v("--hair-strong"), studio: v("--studio"),
      live: v("--live"), canvas: v("--canvas"), ok: v("--status-ok"), warn: v("--status-warning"),
    };
  }

  private get end() { return this.P[N - 1]; }

  private layout = () => {
    const r = this.cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const oldW = this.W, oldH = this.H;
    this.W = r.width;
    this.H = r.height;
    if (!this.W || !this.H) return;
    this.cv.width = Math.round(this.W * dpr);
    this.cv.height = Math.round(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { W, H } = this;
    const lw = Math.min(230, W * 0.3);
    this.laptop = { x: Math.max(16, W * 0.04), y: H * 0.2, w: lw, h: lw * 0.62 };
    this.anchor = { x: this.laptop.x + lw + 10, y: this.laptop.y + this.laptop.h + 16 };
    const K = (this.K = Math.max(0.7, Math.min(1, W / 760)));
    const pw = 176 * K, ph = 88 * K, labels = W >= 560;
    this.socket = { cx: W - pw / 2 - (labels ? 112 : 24), cy: H * 0.48, w: pw, h: ph, k: K, labels };
    const g = { w: pw * 0.8, h: ph * 0.78, boot: 18 * K, cx: 0 };
    g.cx = g.boot + g.w * 0.43 - 2 * K;
    this.plugGeo = g;
    this.PLUG = g.cx * 2;
    this.target = { x: this.socket.cx - g.cx, y: this.socket.cy };
    this.seg = (Math.hypot(this.target.x - this.anchor.x, this.target.y - this.anchor.y) * 1.45) / (N - 1);
    if (!oldW) {
      this.P.forEach((p, i) => {
        const t = i / (N - 1);
        p.x = p.px = this.anchor.x + t * (W * 0.42);
        p.y = p.py = this.anchor.y - 30 * Math.sin(t * Math.PI);
      });
    } else {
      const fx = W / oldW, fy = H / oldH;
      this.P.forEach((p) => { p.x *= fx; p.px *= fx; p.y *= fy; p.py *= fy; });
    }
    if (this.mode === "seated") { this.sx.snap(this.target.x); this.sy.snap(this.target.y); }
    this.draw();
    this.wake();
  };

  private pinPos() {
    if (this.mode === "drag") {
      let x = this.pointer.x - this.grab.dx, y = this.pointer.y - this.grab.dy;
      const d = Math.hypot(x - this.target.x, y - this.target.y), R = 90;
      // a magnet near the port
      if (d < R) { const k = Math.pow(1 - d / R, 2) * 0.85; x += (this.target.x - x) * k; y += (this.target.y - y) * k; }
      return { x, y };
    }
    return { x: this.sx.x, y: this.sy.x };
  }

  private sim(dt: number) {
    const { P, W, H } = this;
    const g = 2200, damp = 0.992, floor = H - 10;
    for (let i = 1; i < N; i++) {
      const p = P[i];
      const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + g * dt * dt;
    }
    const pin = this.mode !== "free" ? this.pinPos() : null;
    for (let it = 0; it < 28; it++) {
      P[0].x = this.anchor.x; P[0].y = this.anchor.y;
      P[1].x = this.anchor.x + this.seg * 0.9; P[1].y = this.anchor.y;
      if (pin) { this.end.x = pin.x; this.end.y = pin.y; }
      for (let i = 0; i < N - 1; i++) {
        const a = P[i], b = P[i + 1];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4;
        const diff = (d - this.seg) / d;
        const fixA = i < 2, fixB = i + 1 === N - 1 && !!pin;
        const wa = fixA ? 0 : fixB ? 1 : 0.5, wb = fixB ? 0 : fixA ? 1 : 0.5;
        a.x += dx * diff * wa; a.y += dy * diff * wa;
        b.x -= dx * diff * wb; b.y -= dy * diff * wb;
      }
      for (let i = 2; i < N; i++) {
        const p = P[i], f = i === N - 1 ? H - 8 - this.plugGeo.h / 2 : floor;
        if (p.y > f) { p.y = f; p.px += (p.x - p.px) * 0.25; }
        if (p.x < 6) p.x = 6;
        if (p.x > W - 6) p.x = W - 6;
      }
    }
    if (pin) { this.end.x = pin.x; this.end.y = pin.y; }
    let e = 0;
    for (const p of P) e += Math.abs(p.x - p.px) + Math.abs(p.y - p.py);
    return e;
  }

  private settle() {
    for (let i = 0; i < 6; i++) this.sim(1 / 60);
    for (const p of this.P) { p.px = p.x; p.py = p.y; }
    return 0;
  }

  private tick = (dt: number) => {
    if (!this.W) return false;
    if (this.mode === "seat") {
      this.sx.step(dt); this.sy.step(dt);
      if (this.sx.rest && this.sy.rest) { this.mode = "seated"; this.on.seat(); }
    }
    const e = this.reduce() ? this.settle() : this.sim(dt);
    const P = this.P;
    const tA = this.seated ? 0 : Math.atan2(this.end.y - P[N - 3].y, this.end.x - P[N - 3].x);
    const near = this.mode === "seat" ? Math.min(1, Math.hypot(this.sx.x - this.target.x, this.sy.x - this.target.y) / 60) : 1;
    this.plugAngle = this.mode === "seated" ? 0 : lerpAngle(0, tA, near);
    this.packets = this.packets.filter((p) => (p.t += dt * p.s) < 1);
    this.draw();
    this.quiet = e < 0.15 && this.mode !== "drag" && this.mode !== "seat" && !this.packets.length ? this.quiet + 1 : 0;
    return this.quiet < 20 || this.session().phase === "busy";
  };

  private along(t: number) {
    const P = this.P, ls: number[] = [];
    let L = 0;
    for (let i = 0; i < N - 1; i++) { const l = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y); ls.push(l); L += l; }
    let d = t * L;
    for (let i = 0; i < N - 1; i++) {
      if (d <= ls[i]) { const k = d / ls[i]; return { x: P[i].x + (P[i + 1].x - P[i].x) * k, y: P[i].y + (P[i + 1].y - P[i].y) * k }; }
      d -= ls[i];
    }
    return this.end;
  }

  /* ---------- drawing ---------- */
  private draw() {
    const { ctx, W, H, col, P } = this;
    if (!W) return;
    const st = this.session();
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = "miter"; ctx.lineCap = "butt";
    ctx.fillStyle = col.hair; ctx.fillRect(0, H - 6, W, 1);
    // laptop, with the app's own reading on its screen
    const L = this.laptop;
    ctx.strokeStyle = col.ink; ctx.lineWidth = 1.5;
    ctx.strokeRect(L.x + 0.75, L.y + 0.75, L.w, L.h);
    ctx.fillStyle = col.studio; ctx.fillRect(L.x + 10, L.y + 10, L.w - 18.5, L.h - 18.5);
    ctx.fillStyle = col.ink; ctx.font = `400 ${Math.max(9, L.w * 0.06)}px "Instrument Sans", sans-serif`;
    ctx.fillText("Hanterill", L.x + 18, L.y + 28);
    ctx.fillStyle = col.hair; ctx.fillRect(L.x + 10, L.y + 36, L.w - 18.5, 1);
    const shown = st.phase === "done" || st.phase === "lost";
    ctx.fillStyle = st.phase === "done" ? col.ink : col.muted;
    ctx.font = `400 ${Math.max(14, L.w * 0.14)}px "Instrument Sans", sans-serif`;
    ctx.fillText(shown ? `${st.soh} %` : "–", L.x + 18, L.y + L.h * 0.68);
    ctx.fillStyle = st.phase === "busy" ? col.live : st.phase === "done" ? col.ink : col.hair;
    ctx.fillRect(L.x + 18, L.y + L.h * 0.78, (L.w - 36) * (st.phase === "busy" ? st.progress : st.phase === "idle" ? 0 : 1) || 1, 2);
    ctx.strokeStyle = col.ink; ctx.beginPath();
    ctx.moveTo(L.x - 8, L.y + L.h + 12.75); ctx.lineTo(L.x + L.w + 18, L.y + L.h + 12.75);
    ctx.lineTo(L.x + L.w + 8, L.y + L.h + 0.75); ctx.lineTo(L.x + 0.75, L.y + L.h + 0.75); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = col.ink; ctx.fillRect(this.anchor.x - 12, this.anchor.y - 5, 10, 10);
    ctx.font = `400 12.5px "Instrument Sans", sans-serif`; ctx.fillStyle = col.muted;
    ctx.fillText(this.labels.computer, L.x, L.y + L.h + 36);
    // cable
    ctx.strokeStyle = col.ink; ctx.lineWidth = 3.5; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y);
    for (let i = 1; i < N - 1; i++) {
      const mx = (P[i].x + P[i + 1].x) / 2, my = (P[i].y + P[i + 1].y) / 2;
      ctx.quadraticCurveTo(P[i].x, P[i].y, mx, my);
    }
    ctx.lineTo(this.end.x, this.end.y); ctx.stroke();
    // packets riding the cable while a read runs
    ctx.fillStyle = col.live;
    for (const p of this.packets) { const q = this.along(p.dir > 0 ? p.t : 1 - p.t); ctx.fillRect(q.x - 4, q.y - 4, 8, 8); }
    const mated = this.mode === "seated" && st.phase !== "idle";
    this.drawPort(st.phase, mated);
    const e = this.end;
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(this.plugAngle); this.drawPlug(); ctx.restore();
    this.drawPins(mated, st);
    if (this.hintOn && this.mode === "free") {
      const S = this.socket;
      ctx.save(); ctx.setLineDash([3, 6]); ctx.strokeStyle = col.ink; ctx.lineWidth = 1.5;
      this.dPath(S.cx, S.cy, S.w + 10, S.h + 10, 20, 12); ctx.stroke(); ctx.restore();
    }
  }

  /** SAE J1962 body: straight top, sides closing in toward the bottom, rounded corners. */
  private dPath(cx: number, cy: number, w: number, h: number, rt: number, rb: number, bottom = 0.76) {
    const { ctx } = this, t = cy - h / 2, b = cy + h / 2, bw = w * bottom;
    ctx.beginPath(); ctx.moveTo(cx, t);
    ctx.arcTo(cx + w / 2, t, cx + bw / 2, b, rt); ctx.arcTo(cx + bw / 2, b, cx - bw / 2, b, rb);
    ctx.arcTo(cx - bw / 2, b, cx - w / 2, t, rb); ctx.arcTo(cx - w / 2, t, cx + w / 2, t, rt); ctx.closePath();
  }

  private plugDist() { return Math.hypot(this.end.x - this.target.x, this.end.y - this.target.y); }

  private drawPort(phase: RigPhase, mated: boolean) {
    const { ctx, col, socket: S, H } = this, k = S.k;
    ctx.fillStyle = col.ink; ctx.fillRect(S.cx - 20 * k, S.cy + S.h / 2 - 4, 40 * k, 12 * k);
    this.dPath(S.cx, S.cy, S.w, S.h, 16 * k, 12 * k); ctx.fill();
    // a ring that warms to amber as the plug comes close, and holds while it reads
    const near = this.mode === "drag" ? Math.max(0, 1 - this.plugDist() / 150) : this.mode === "seat" || mated ? 1 : 0;
    if (near > 0) {
      ctx.save(); ctx.globalAlpha = near; ctx.lineWidth = 2;
      ctx.strokeStyle = phase === "done" ? col.ok : phase === "lost" ? col.warn : col.live;
      this.dPath(S.cx, S.cy, S.w + 10 * k, S.h + 10 * k, 20 * k, 15 * k); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = col.canvas; ctx.globalAlpha = 0.38;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(S.cx + sx * (S.w / 2 - 15 * k), S.cy - S.h / 2 + 13 * k, 4 * k, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 0.16; ctx.fillRect(S.cx - 66 * k, S.cy - 4 * k, 132 * k, 8 * k); ctx.globalAlpha = 1;
    const hinting = this.hintOn && this.mode === "free";
    ctx.font = `400 12.5px "Instrument Sans", sans-serif`; ctx.fillStyle = hinting ? col.ink : col.muted; ctx.textAlign = "center";
    ctx.fillText(hinting ? this.labels.dragHere : this.labels.port, S.cx, Math.min(H - 14, S.cy + S.h / 2 + (S.labels ? 98 : 54) * k));
    ctx.textAlign = "left";
  }

  private drawPlug() {
    const { ctx, col, plugGeo: g, K: k } = this;
    const fade = this.mode === "seated" ? 0 : this.mode === "seat" ? Math.min(1, this.plugDist() / 70) : 1;
    ctx.fillStyle = col.ink;
    ctx.beginPath(); ctx.moveTo(-1, -3 * k); ctx.lineTo(g.boot + 4 * k, -12 * k); ctx.lineTo(g.boot + 4 * k, 12 * k); ctx.lineTo(-1, 3 * k); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col.canvas;
    for (const x of [5, 9, 13]) ctx.fillRect(x * k, -5 * k, 1.2, 10 * k);
    if (fade <= 0) return;
    ctx.save(); ctx.globalAlpha = fade;
    this.dPath(g.cx, 0, g.w, g.h, 13 * k, 9 * k); ctx.fillStyle = col.studio; ctx.fill();
    ctx.strokeStyle = col.ink; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = col.ink;
    const pitch = 13 * k;
    for (let n = 0; n < 16; n++) {
      const x = g.cx + ((n % 8) - 3.5) * pitch, y = (n < 8 ? -14 : 14) * k;
      ctx.fillRect(x - 2 * k, y - 2.5 * k, 4 * k, 5 * k);
    }
    ctx.lineWidth = 1; ctx.strokeRect(g.cx - 52 * k, -3 * k, 104 * k, 6 * k);
    if (this.hover && this.mode === "free") { ctx.globalAlpha = 1; ctx.strokeRect(-6.5, -g.h / 2 - 7.5, g.cx + g.w / 2 + 14, g.h + 15); }
    ctx.restore();
  }

  private drawPins(mated: boolean, st: { phase: RigPhase; progress: number }) {
    const { ctx, col, socket: S } = this, k = S.k;
    const pitch = 16.5 * k, cw = 12 * k, chh = 14 * k;
    const busy = st.phase === "busy", done = st.phase === "done", lost = st.phase === "lost";
    const px = (n: number) => S.cx + (((n - 1) % 8) - 3.5) * pitch;
    const py = (n: number) => S.cy + (n <= 8 ? -17 : 17) * k;
    const lit = (n: number): string | null => {
      const r = ROLE[n];
      if (!mated && !lost) return null;
      if (lost) return r === "eth" ? col.warn : null;
      if (r === "act") return busy ? col.live : col.canvas;
      if (r === "eth") return busy ? (st.progress > 0.06 ? col.live : null) : done ? col.ok : null;
      if (r === "pwr" || r === "gnd") return col.canvas;
      return null;
    };
    ctx.font = `500 ${Math.max(8, Math.round(8.5 * k))}px "IBM Plex Mono", monospace`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let n = 1; n <= 16; n++) {
      const x = px(n), y = py(n), f = lit(n), role = ROLE[n];
      ctx.save();
      if (f) { ctx.fillStyle = f; ctx.fillRect(x - cw / 2, y - chh / 2, cw, chh); }
      else { ctx.globalAlpha = 0.1; ctx.fillStyle = col.canvas; ctx.fillRect(x - cw / 2, y - chh / 2, cw, chh); ctx.globalAlpha = 1; }
      ctx.strokeStyle = col.canvas; ctx.lineWidth = 1; ctx.globalAlpha = role ? 0.9 : 0.28;
      if (!f) ctx.strokeRect(x - cw / 2 + 0.5, y - chh / 2 + 0.5, cw - 1, chh - 1);
      ctx.globalAlpha = f ? 1 : role ? 0.95 : 0.4;
      ctx.fillStyle = f ? (f === col.canvas ? col.ink : "#000") : col.canvas;
      ctx.fillText(String(n), x, y + 0.5);
      ctx.restore();
    }
    ctx.textBaseline = "alphabetic";
    if (!S.labels) {
      ctx.font = `400 12px "Instrument Sans", sans-serif`; ctx.fillStyle = col.muted; ctx.textAlign = "center";
      ctx.fillText(this.labels.ethernetPins, S.cx, S.cy + S.h / 2 + 26 * k);
      ctx.textAlign = "left";
      return;
    }
    // leaders: straight out of the pin, a rounded elbow, then across to the column
    ctx.font = `400 12px "Instrument Sans", sans-serif`; ctx.textBaseline = "middle";
    const top = S.cy - S.h / 2, bot = S.cy + S.h / 2 + 8 * k, r = 7 * k;
    const colX = (side: number) => (side < 0 ? S.cx - S.w / 2 - 22 * k : S.cx + S.w / 2 + 22 * k);
    for (const Lb of LABEL_POS) {
      const up = Lb.n <= 8, x = Math.round(px(Lb.n)) + 0.5, y0 = py(Lb.n) + (up ? -chh / 2 : chh / 2);
      const ly = Math.round(up ? top - (14 + Lb.lv * 19) * k : bot + (14 + Lb.lv * 19) * k) + 0.5, cx2 = colX(Lb.side);
      const f = lit(Lb.n), active = !!f && f !== col.canvas;
      ctx.strokeStyle = active ? f! : f ? col.ink : col.hair; ctx.lineWidth = active ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, ly + (up ? r : -r)); ctx.arcTo(x, ly, x + Lb.side * r, ly, r); ctx.lineTo(cx2, ly); ctx.stroke();
      ctx.fillStyle = active || f ? col.ink : col.muted; ctx.textAlign = Lb.side < 0 ? "right" : "left";
      ctx.fillText(this.labels.pins[Lb.n] ?? "", cx2 + Lb.side * 6, ly);
    }
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  }

  private rect: DOMRect | null = null;

  /* ---------- input: grab with offset, track velocity, throw ---------- */
  private local(ev: { clientX: number; clientY: number; timeStamp?: number }) {
    const r = (this.rect ??= this.cv.getBoundingClientRect());
    return { x: ev.clientX - r.left, y: ev.clientY - r.top, t: ev.timeStamp ?? performance.now() };
  }

  private plugHit(p: { x: number; y: number }) {
    const e = this.end;
    const cx = e.x + (Math.cos(this.plugAngle) * this.PLUG) / 2, cy = e.y + (Math.sin(this.plugAngle) * this.PLUG) / 2;
    return Math.hypot(p.x - cx, p.y - cy) < Math.max(40, this.plugGeo.w * 0.5);
  }

  private seatFrom(v: { vx: number; vy: number }, slow = false) {
    const e = this.end;
    this.sx.x = e.x; this.sy.x = e.y; this.sx.v = v.vx; this.sy.v = v.vy;
    this.sx.t = this.target.x; this.sy.t = this.target.y;
    const r = slow ? 0.75 : 0.32;
    this.sx.tune(r, 0.72); this.sy.tune(r, 0.72);
    this.hintOn = false;
    if (this.reduce()) { this.sx.snap(this.target.x); this.sy.snap(this.target.y); }
    this.mode = "seat";
    this.wake();
  }

  private bindInput() {
    const cv = this.cv;
    const add = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      cv.addEventListener(type, fn as EventListener, opts);
      this.disposers.push(() => cv.removeEventListener(type, fn as EventListener, opts));
    };
    const invalidateRect = () => { this.rect = null; };
    window.addEventListener("scroll", invalidateRect, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });
    this.disposers.push(() => {
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
    });
    // A touch that lands on the plug is ours: block the page scroll for that touch only.
    add("touchstart", (ev) => { const t = ev.touches[0]; if (t && this.plugHit(this.local(t))) ev.preventDefault(); }, { passive: false });
    add("pointerdown", (ev) => {
      const p = this.local(ev);
      if (!this.plugHit(p)) return;
      this.on.touch();
      cv.setPointerCapture(ev.pointerId);
      ev.preventDefault();
      const e = this.end;
      this.grab = { dx: p.x - e.x, dy: p.y - e.y };
      this.pointer = p; this.hist = [p];
      if (this.seated) this.on.unseat();
      this.mode = "drag"; cv.style.cursor = "grabbing";
      this.wake();
    });
    add("pointermove", (ev) => {
      const p = this.local(ev);
      if (this.mode === "drag") { this.pointer = p; this.hist.push(p); if (this.hist.length > 6) this.hist.shift(); return; }
      const h = this.plugHit(p);
      if (h !== this.hover) { this.hover = h; cv.style.cursor = h ? "grab" : ""; this.draw(); }
    });
    const release = () => {
      if (this.mode !== "drag") return;
      const e = this.end;
      cv.style.cursor = this.hover ? "grab" : "";
      const a = this.hist[0], b = this.hist[this.hist.length - 1];
      const dt = Math.max(16, b.t - a.t) / 1000;
      const vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
      if (Math.hypot(e.x - this.target.x, e.y - this.target.y) < 60) this.seatFrom({ vx, vy });
      else { this.mode = "free"; e.px = e.x - vx / 60; e.py = e.y - vy / 60; } // the rope inherits the throw
      this.wake();
    };
    add("pointerup", release);
    add("pointercancel", release);
  }
}

function lerpAngle(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + d * t;
}
