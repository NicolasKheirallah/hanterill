"use client";
/**
 * Vehicle diagnostics instruments, ported from
 * design/redesign/vehicle-diagnostics.html: the scan, the fault list, the
 * before/after comparison and the registry table. Sample data only: the scan
 * timings and faults come from src/lib/scan-sim.ts, the units from
 * src/lib/ecus.ts.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Spring, run, stop, type Ticker } from "@/lib/spring";
import { ecus, type Ecu } from "@/lib/ecus";
import { SCAN_END, simEcus, stageAt, type ScanStage, type SimFault } from "@/lib/scan-sim";
import { ChoiceRow, RM } from "@/components/redesign/fx";

type Domain = Ecu["domain"];
const DOMAINS: Domain[] = ["gateway", "energy", "chassis", "cabin"];
const ECUS_BY_DOMAIN = Object.fromEntries(
  DOMAINS.map((d) => [d, ecus.filter((e) => e.domain === d)]),
) as Record<Domain, Ecu[]>;
const ORDER: ScanStage[] = ["discovering", "detected", "routing", "scanning", "complete"];
type FaultState = SimFault["status"] | "active";
/** status mark class for each fault state (base.css `.status`) */
const MARK: Record<FaultState, string> = { active: "fault", pending: "test", stored: "part", historical: "" };

type Fault = SimFault & { ecu: string };
const FAULTS: Fault[] = simEcus.flatMap((e) => e.faults.map((f) => ({ ...f, ecu: e.code })));
const byCode = Object.fromEntries(ecus.map((e) => [e.code, e]));
const faultOf = Object.fromEntries(FAULTS.map((f) => [f.ecu, f]));
const atOf = Object.fromEntries(simEcus.map((e) => [e.code, e.at]));

function useStateWord() {
  const td = useTranslations("demo");
  return (s: FaultState) =>
    td(s === "active" ? "stateActive" : s === "pending" ? "statePending" : s === "stored" ? "stateStored" : "stateHistorical");
}

function Mark({ s }: { s: FaultState }) {
  const word = useStateWord();
  return (
    <span className={`status ${MARK[s]}`}>
      <i aria-hidden />
      {word(s)}
    </span>
  );
}

/* ---------------- the scan ---------------- */

export function DiagScan() {
  const t = useTranslations("diagPage");
  const word = useStateWord();
  const [simT, setSimT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const modsRef = useRef<HTMLDivElement>(null);
  const simRef = useRef(0);
  const inViewRef = useRef(true);
  const count = useRef(new Spring(0, { response: 0.25, damping: 1 }));

  const stage = stageAt(simT);
  const done = stage === "complete";
  const { answered, withF } = useMemo(() => {
    let ans = 0;
    let flt = 0;
    for (let i = 0; i < ecus.length; i++) {
      const e = ecus[i];
      if (simT >= atOf[e.code] && !e.variant) {
        ans++;
        if (faultOf[e.code]) flt++;
      }
    }
    return { answered: ans, withF: flt };
  }, [simT]);

  // Throttle React state updates to ~10 Hz (every 100ms) and pause while off-screen
  useEffect(() => {
    if (!playing) return;
    let lastEmit = -100;
    const tick: Ticker = (dt) => {
      if (!inViewRef.current) return true;
      simRef.current = Math.min(SCAN_END, simRef.current + dt * 1000);
      if (simRef.current >= SCAN_END) {
        setSimT(SCAN_END);
        setPlaying(false);
        return false;
      }
      if (simRef.current - lastEmit >= 100) {
        lastEmit = simRef.current;
        setSimT(simRef.current);
      }
      return true;
    };
    run(tick);
    return () => stop(tick);
  }, [playing]);

  // the big number follows the answered count on a spring
  useEffect(() => {
    const s = count.current;
    s.t = answered;
    const tick: Ticker = (dt) => {
      s.step(dt);
      if (numRef.current) numRef.current.textContent = String(Math.round(s.x));
      return !s.rest;
    };
    if (RM()) {
      s.snap(answered);
      if (numRef.current) numRef.current.textContent = String(answered);
      return;
    }
    run(tick);
    return () => stop(tick);
  }, [answered]);

  const start = () => {
    if (simRef.current >= SCAN_END) {
      simRef.current = 0;
      setSimT(0);
    }
    if (RM()) {
      simRef.current = SCAN_END;
      setSimT(SCAN_END);
      return;
    }
    setPlaying(true);
  };

  // start by itself the first time the scan comes into view; track visibility to pause off-screen
  useEffect(() => {
    const el = modsRef.current;
    if (!el) return;
    let timer = 0;
    let started = false;
    const io = new IntersectionObserver(
      (es) => {
        const vis = es.some((e) => e.isIntersecting);
        inViewRef.current = vis;
        if (vis && !started) {
          started = true;
          timer = window.setTimeout(start, RM() ? 0 : 500);
        }
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const cls = (e: Ecu) => {
    if (simT < atOf[e.code]) return "";
    if (e.variant) return done ? "nf" : "";
    const f = faultOf[e.code];
    return "ans" + (f ? ` f-${f.status}` : "");
  };

  const selE = sel ? byCode[sel] : null;
  const selState = (() => {
    if (!selE) return "";
    const c = cls(selE);
    if (!c) return t("notReached");
    if (c === "nf") return t("notFitted");
    const f = faultOf[selE.code];
    return f ? t("faultOn", { state: word(f.status), code: f.code }) : t("noFaults");
  })();

  const pick = (code: string) => {
    setSel(code);
    const f = faultOf[code];
    const e = byCode[code];
    if (f && cls(e).startsWith("ans")) {
      window.dispatchEvent(new CustomEvent("hx-fault", { detail: f.code }));
      document.getElementById("faults")?.scrollIntoView({ behavior: RM() ? "auto" : "smooth" });
    }
  };

  const k = ORDER.indexOf(stage);
  const tone = done ? "ok" : stage === "idle" ? "" : "test";

  return (
    <div className="dg-inst">
      <div className="dg-scan">
        <div className="dg-top">
          <p className="label">{t("answering")}</p>
          <p className="label">{t("vehicle")}</p>
        </div>
        <p className="dg-num">
          <span className="n" ref={numRef}>
            0
          </span>
          <span className="of">/ {ecus.length}</span>
        </p>
        <p className="dg-stage">
          <span className={`status ${tone}`}>
            <i aria-hidden />
            {t(`stage.${stage}`)}
          </span>
          <span className="label">
            {stage === "idle"
              ? t("subIdle")
              : done
                ? t("subDone", { answered, silent: ecus.length - answered })
                : t("subRun")}
          </span>
        </p>
        <div className="dg-mods" ref={modsRef}>
          {DOMAINS.map((d) => {
            const rows = ECUS_BY_DOMAIN[d];
            return (
              <div key={d} className="dg-dom">
                <p className="label">
                  <span>{t(`domains.${d}`)}</span>
                  <span>{rows.length}</span>
                </p>
                <div className="dg-cells">
                  {rows.map((e) => (
                    <button
                      key={e.code}
                      type="button"
                      className={`dg-mod ${cls(e)}${sel === e.code ? " sel" : ""}`}
                      aria-label={`${e.code}, ${e.name}`}
                      onPointerEnter={() => setSel(e.code)}
                      onFocus={() => setSel(e.code)}
                      onClick={() => pick(e.code)}
                    >
                      <span>{e.code}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <p className="dg-legend">
          <span><i />{t("legAnswered")}</span>
          <span><i className="f" />{t("legStored")}</span>
          <span><i className="p" />{t("legPending")}</span>
          <span><i className="nf" />{t("legNf")}</span>
        </p>
        <p className="dg-read" aria-live="polite">
          {selE ? (
            <>
              <span className="c">
                {selE.code} · {selE.address}
              </span>
              {selE.name}
              <br />
              <span className="muted">
                {selState}
                {selE.variant ? ` · ${t("refRow")}` : ""}
              </span>
            </>
          ) : (
            <span className="muted">{t("pointHint")}</span>
          )}
        </p>
        <div className="dg-sum">
          <div><span className="label">{t("sAnswered")}</span><b>{answered}</b></div>
          <div><span className="label">{t("sWith")}</span><b>{withF}</b></div>
          <div><span className="label">{t("sFaults")}</span><b>{withF}</b></div>
        </div>
        <div className="dg-ctl">
          <button className="btn primary" type="button" onClick={start} disabled={playing}>
            {playing ? t("scanning") : done ? t("again") : simT > 0 ? t("resume") : t("start")}
          </button>
          <button className="btn secondary" type="button" disabled={!playing} onClick={() => setPlaying(false)}>
            {!playing && simT > 0 && !done ? t("paused") : t("pause")}
          </button>
        </div>
      </div>
      <aside className="dg-prov" aria-label={t("howTitle")}>
        <h2>{t("howTitle")}</h2>
        <ol>
          {ORDER.map((s, i) => (
            <li key={s} className={k < 0 ? "wait" : i < k || done ? "done" : i === k ? "now" : "wait"}>
              <span className="k">{i + 1}</span>
              <span className="t">{t(`stage.${s}`)}</span>
              <span className="d">{t(`steps.${s}`)}</span>
            </li>
          ))}
        </ol>
        <p className="sample">{t("silentNote")}</p>
      </aside>
    </div>
  );
}

/* ---------------- fault list ---------------- */

export function FaultList() {
  const t = useTranslations("diagPage");
  const td = useTranslations("demo");
  const [mode, setMode] = useState<"attn" | "all">("attn");
  const [code, setCode] = useState("B1C15-13");
  const detRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  const shown = FAULTS.filter((f) => mode === "all" || f.status === "pending");

  useEffect(() => {
    const on = (e: Event) => {
      setMode("all");
      setCode((e as CustomEvent<string>).detail);
    };
    window.addEventListener("hx-fault", on);
    return () => window.removeEventListener("hx-fault", on);
  }, []);

  // keep the detail on a code that is still listed
  const current = shown.find((f) => f.code === code) ?? shown[0];

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!RM()) detRef.current?.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
  }, [current?.code]);

  const detail = (f: Fault) =>
    f.code in (td.raw("faultDetails") as Record<string, string>) ? td(`faultDetails.${f.code}`) : t(`faultDetails.${f.code}`);

  return (
    <>
      <div className="dg-faults">
        <div>
          <ChoiceRow
            label={t("show")}
            value={mode}
            onChange={setMode}
            options={[
              { id: "attn", label: t("attn") },
              { id: "all", label: t("all") },
            ]}
          />
          <ul className="dg-flist">
            {shown.map((f) => (
              <li key={f.code}>
                <button type="button" aria-pressed={current?.code === f.code} onClick={() => setCode(f.code)}>
                  <span className="code">{f.code}</span>
                  <span>
                    <span className="ttl">{td(`faultTitles.${f.code}`)}</span>
                    <span className="ecu">
                      {byCode[f.ecu].name} · {f.ecu}
                    </span>
                  </span>
                  <Mark s={f.status} />
                </button>
              </li>
            ))}
            {shown.length === 0 ? <li className="empty">{t("noneAttn")}</li> : null}
          </ul>
        </div>
        <div className="dg-det" ref={detRef} aria-live="polite">
          {current ? (
            <>
              <p className="label">{byCode[current.ecu].name}</p>
              <p className="code">{current.code}</p>
              <h3>{td(`faultTitles.${current.code}`)}</h3>
              <p className="detail">{detail(current)}</p>
              <dl>
                <div><dt>{t("status")}</dt><dd><Mark s={current.status} /></dd></div>
                <div><dt>{t("lastSeen")}</dt><dd>{td(current.lastSeenKey)}</dd></div>
                <div><dt>{t("snapshot")}</dt><dd>{current.snapshot ? t("snapYes") : t("snapNo")}</dd></div>
                <div><dt>{t("unit")}</dt><dd className="mono">{current.ecu} · {byCode[current.ecu].address}</dd></div>
              </dl>
              <p className="hint">{t("snapHint")}</p>
            </>
          ) : null}
        </div>
      </div>
      <div className="dg-states">
        {(["active", "pending", "stored", "historical"] as const).map((s) => (
          <div key={s}>
            <Mark s={s} />
            <p>{td(`state${s[0].toUpperCase()}${s.slice(1)}Note`)}</p>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- before and after ---------------- */

const DIFF: [string, FaultState, FaultState | null, "changed" | "cleared" | "still"][] = [
  ["P1A2E-71", "stored", "historical", "changed"],
  ["B1C15-13", "pending", null, "cleared"],
  ["U110B-87", "historical", "historical", "still"],
];

export function BeforeAfter() {
  const t = useTranslations("diagPage");
  const [shown, setShown] = useState<"0" | "1">("1");
  return (
    <>
      <ChoiceRow
        label={t("compare")}
        value={shown}
        onChange={setShown}
        options={[
          { id: "0", label: t("beforeOnly") },
          { id: "1", label: t("beforeAfter") },
        ]}
      />
      <div className="dg-diff" data-shown={shown}>
        <div className="head"><span>{t("beforeHead")}</span><span className="label">{t("codes", { n: 3 })}</span></div>
        <div className="head mid"><span className="label">{t("change")}</span></div>
        <div className="head"><span>{t("afterHead")}</span><span className="label after">{t("codes", { n: 2 })}</span></div>
        {DIFF.map(([code, before, after, change], i) => (
          <div className="row" key={code} style={{ ["--r" as string]: i }}>
            <div className="cell" data-l={t("before")}>
              <code>{code}</code>
              <Mark s={before} />
            </div>
            <div className="cell mid after">{t(change)}</div>
            <div className={`cell after${after ? "" : " gone"}`} data-l={t("after")}>
              <code>{code}</code>
              {after ? <Mark s={after} /> : <span>{t("notReported")}</span>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------------- registry ---------------- */

export function Registry() {
  const t = useTranslations("diagPage");
  const [dom, setDom] = useState<Domain>("gateway");
  const wrap = useRef<HTMLDivElement>(null);
  const prev = useRef<{ d: Domain; h: number }>({ d: "gateway", h: 0 });
  const rows = useMemo(() => ecus.filter((e) => e.domain === dom), [dom]);

  // the height springs between table sizes; rows slide in from the side picked
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const was = prev.current;
    const h1 = el.offsetHeight;
    prev.current = { d: dom, h: h1 };
    if (was.d === dom || !was.h || RM()) return;
    const dir = DOMAINS.indexOf(dom) > DOMAINS.indexOf(was.d) ? 1 : -1;
    const s = new Spring(was.h, { response: 0.38, damping: 1 });
    s.t = h1;
    el.style.height = `${was.h}px`;
    const tick: Ticker = (dt) => {
      s.step(dt);
      el.style.height = `${s.x}px`;
      if (s.rest) {
        el.style.height = "";
        return false;
      }
      return true;
    };
    run(tick);
    el.querySelector("tbody")?.animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    return () => {
      stop(tick);
      el.style.height = "";
    };
  }, [dom]);

  return (
    <>
      <div className="dg-inv-tools">
        <ChoiceRow
          label={t("domain")}
          value={dom}
          onChange={setDom}
          options={DOMAINS.map((d) => ({ id: d, label: t(`domains.${d}`) }))}
        />
        <span className="label">{t("domCount", { n: rows.length, dtc: rows.filter((r) => r.dtc).length })}</span>
      </div>
      <div className="dg-inv-wrap" ref={wrap}>
        <table className="dg-inv">
          <thead>
            <tr>
              <th scope="col">{t("thCode")}</th>
              <th scope="col">{t("thUnit")}</th>
              <th scope="col" className="hide-s">{t("thAddr")}</th>
              <th scope="col">{t("thDtc")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code} className={r.variant ? "ref" : ""}>
                <td className="c">{r.code}</td>
                <td>
                  {r.name}
                  {r.variant ? <span className="label"> · {t("reference")}</span> : null}
                </td>
                <td className="a hide-s">{r.address}</td>
                <td>{r.dtc ? t("yes") : t("no")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
