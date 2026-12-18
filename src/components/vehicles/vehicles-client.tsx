"use client";
/**
 * Vehicles page instruments, ported from design/redesign/vehicles.html: the
 * car checker (search, make filter, verdict), the function matrix and the
 * service-mode list. All data comes from src/lib/vehicles.ts.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Spring, run, stop, type Ticker } from "@/lib/spring";
import {
  platformMeta,
  platformsInOrder,
  serviceFamilies,
  vehicleAnchor,
  vehicles,
  type Capability,
  type CapStatus,
  type ServiceStatus,
  type SupportStatus,
  type VehicleSupport,
} from "@/lib/vehicles";
import { site } from "@/lib/site";
import { ChoiceRow, RM } from "@/components/redesign/fx";

export const CAPS: Capability[] = [
  "connection",
  "ecu-discovery",
  "dtc-scan",
  "battery-soh",
  "cell-potentials",
  "live-data",
  "service-routines",
];

/** status mark class (base.css `.status`) per support state */
export const TONE: Record<SupportStatus, string> = {
  supported: "ok",
  partial: "part",
  testing: "test",
  wip: "prog",
  research: "out",
  detection: "out",
  planned: "out",
};
export const CAP_TONE: Record<CapStatus, string> = {
  supported: "ok",
  partial: "part",
  "in-progress": "prog",
  "not-verified": "prog",
  none: "out",
};
const SVC_TONE: Record<ServiceStatus, string> = { beta: "test", unrecovered: "out", refused: "out" };

const MAKES = ["Polestar", "Volvo", "Zeekr", "Lynk & Co"] as const;
const carName = (v: VehicleSupport) => (v.manufacturer === "Lynk & Co" ? `Lynk & Co ${v.model}` : v.model);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9& ]+/g, " ");
const hay = (v: VehicleSupport) => norm(`${v.manufacturer} ${v.model} ${platformMeta[v.platform].label}`);

export function Mark({ tone, children }: { tone: string; children: React.ReactNode }) {
  return (
    <span className={`status ${tone}`}>
      <i aria-hidden />
      <b>{children}</b>
    </span>
  );
}

/* ---------------- the checker ---------------- */

export function CarChecker() {
  const t = useTranslations("vehiclePage");
  const tp = useTranslations("platforms");
  const [q, setQ] = useState("");
  const [make, setMake] = useState<string>("");
  const [picked, setPicked] = useState<string | null>(null);
  const [notListed, setNotListed] = useState(false);
  const [lit, setLit] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const prevTops = useRef(new Map<string, number>());
  const prevH = useRef(0);

  const terms = norm(q).split(/\s+/).filter(Boolean);
  const shown = vehicles.filter((v) => (!make || v.manufacturer === make) && terms.every((x) => hay(v).includes(x)));
  const shownIds = shown.map(vehicleAnchor).join(",");
  const car = picked ? vehicles.find((v) => vehicleAnchor(v) === picked) ?? null : null;

  // deep link: /vehicles#polestar-polestar-2 opens that car; the hash is
  // readable only in the browser, so one mount-time sync
  useEffect(() => {
    const open = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (vehicles.some((v) => vehicleAnchor(v) === h)) {
        setPicked(h);
        setNotListed(false);
      }
    };
    open();
    const onPick = (e: Event) => {
      setPicked((e as CustomEvent<string>).detail);
      setNotListed(false);
    };
    window.addEventListener("hashchange", open);
    window.addEventListener("hx-car", onPick);
    return () => {
      window.removeEventListener("hashchange", open);
      window.removeEventListener("hx-car", onPick);
    };
  }, []);

  // FLIP: rows that stay glide to their new place, new rows fade up
  useLayoutEffect(() => {
    const ul = listRef.current;
    if (!ul) return;
    const next = new Map<string, number>();
    ul.querySelectorAll<HTMLLIElement>("li[data-id]").forEach((li) => next.set(li.dataset.id!, li.getBoundingClientRect().top));
    if (!RM() && prevTops.current.size) {
      ul.querySelectorAll<HTMLLIElement>("li[data-id]").forEach((li) => {
        const was = prevTops.current.get(li.dataset.id!);
        const now = next.get(li.dataset.id!)!;
        if (was === undefined) li.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.7,.2,1)" });
        else if (Math.abs(was - now) > 1) li.animate([{ transform: `translateY(${was - now}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
      });
    }
    prevTops.current = next;
  }, [shownIds]);

  // the verdict: height springs between contents (desktop), function rows
  // light one after another
  useLayoutEffect(() => {
    const el = verdictRef.current;
    if (!el) return;
    const to = el.getBoundingClientRect().height;
    const from = prevH.current;
    prevH.current = to;
    if (RM() || !from || Math.abs(to - from) < 3 || innerWidth <= 960) return;
    const s = new Spring(from, { response: 0.42, damping: 1 });
    s.t = to;
    el.style.height = `${from}px`;
    el.style.overflow = "hidden";
    const tick: Ticker = (dt) => {
      s.step(dt);
      el.style.height = `${s.x}px`;
      if (s.rest) {
        el.style.height = "";
        el.style.overflow = "";
        return false;
      }
      return true;
    };
    run(tick);
    return () => {
      stop(tick);
      el.style.height = "";
      el.style.overflow = "";
    };
  }, [picked, notListed]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!car) return;
    if (RM()) {
      setLit(CAPS.length);
      return;
    }
    setLit(0);
    const timers = CAPS.map((_, i) => window.setTimeout(() => setLit(i + 1), 260 + i * 90));
    return () => timers.forEach(clearTimeout);
  }, [car]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const choose = (id: string, scroll: boolean) => {
    setPicked(id);
    setNotListed(false);
    history.replaceState(null, "", `#${id}`);
    if (scroll && innerWidth <= 960) verdictRef.current?.scrollIntoView({ behavior: RM() ? "auto" : "smooth", block: "start" });
  };
  const reset = () => {
    setQ("");
    setMake("");
    inputRef.current?.focus();
  };

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && shown[0]) choose(vehicleAnchor(shown[0]), true);
    if (e.key === "Escape" && q) setQ("");
    if (e.key === "ArrowDown") {
      e.preventDefault();
      listRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    }
  };
  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const btns = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowUp" && i <= 0) return inputRef.current?.focus();
    btns[Math.max(0, Math.min(btns.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };

  const count = (m: string) => vehicles.filter((v) => v.manufacturer === m).length;

  return (
    <div className="vh-checker">
      <div className="vh-pick">
        <label className="vh-qlabel" htmlFor="vh-q">
          <span>{t("yourCar")}</span>
          <span id="vh-count">
            {shown.length === vehicles.length ? t("cars", { n: shown.length }) : t("carsOf", { n: shown.length, total: vehicles.length })}
          </span>
        </label>
        <div className="vh-field">
          <input
            id="vh-q"
            ref={inputRef}
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder={t("placeholder")}
            aria-controls="vh-cars"
            aria-describedby="vh-count"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onInputKey}
          />
          {q ? (
            <button className="x" type="button" aria-label={t("clear")} onClick={() => { setQ(""); inputRef.current?.focus(); }}>
              ✕
            </button>
          ) : null}
        </div>
        <ChoiceRow
          className="vh-make"
          label={t("make")}
          value={make}
          onChange={setMake}
          options={[
            { id: "", label: `${t("all")} ${vehicles.length}` },
            ...MAKES.map((m) => ({ id: m, label: `${m} ${count(m)}` })),
          ]}
        />
        <ul className="vh-cars" id="vh-cars" ref={listRef} onKeyDown={onListKey}>
          {shown.map((v) => {
            const id = vehicleAnchor(v);
            return (
              <li key={id} data-id={id}>
                <button className="vh-car" type="button" aria-pressed={picked === id && !notListed} onClick={() => choose(id, true)}>
                  <span className="m">{carName(v)}</span>
                  <Mark tone={TONE[v.status]}>{tp(`status.${v.status}`)}</Mark>
                  <span className="mk">
                    {v.manufacturer} · {platformMeta[v.platform].label} · {t(`pt.${v.powertrain}`)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {shown.length === 0 ? (
          <p className="vh-nomatch">
            {t("noMatch", { q: q || make })}{" "}
            <button type="button" className="vh-linkbtn" onClick={reset}>
              {t("showAll", { n: vehicles.length })}
            </button>
            .
          </p>
        ) : null}
        <p className="vh-notlisted">
          {t("notListedQ")}{" "}
          <button
            type="button"
            className="vh-linkbtn"
            onClick={() => {
              setNotListed(true);
              setPicked(null);
              history.replaceState(null, "", location.pathname);
            }}
          >
            {t("notListedBtn")}
          </button>
        </p>
      </div>

      <div className="vh-verdict" ref={verdictRef} aria-live="polite">
        {notListed ? (
          <div className="vh-in" key="nl">
            <p className="vh-v-car"><span>{t("nlCar")}</span></p>
            <p className="vh-v-word"><i aria-hidden className="out" />{t("nlWord")}</p>
            <p className="vh-v-say">{t("nlSay")}</p>
            <p className="vh-v-note">{t("nlNote")}</p>
            <div className="vh-v-act">
              <a className="btn secondary" href={`${site.repoUrl}/issues`} target="_blank" rel="noreferrer">{t("nlAsk")}</a>
              <a className="btn secondary" href="#platforms">{t("nlPlatforms")}</a>
            </div>
          </div>
        ) : car ? (
          <Verdict car={car} lit={lit} key={vehicleAnchor(car)} />
        ) : (
          <div className="vh-empty">
            <p className="big">{t("emptyBig")}</p>
            <ol>
              {[0, 1, 2].map((i) => (
                <li key={i}><span>{i + 1}</span>{t(`emptySteps.${i}`)}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}

function Verdict({ car, lit }: { car: VehicleSupport; lit: number }) {
  const t = useTranslations("vehiclePage");
  const tp = useTranslations("platforms");
  const P = platformMeta[car.platform];
  const s = car.status;
  return (
    <div className="vh-in">
      <p className="vh-v-car">
        <span>{car.manufacturer} {car.model}</span>
        <span>{car.years}</span>
        <span>{t(`pt.${car.powertrain}`)}</span>
        <span>{t("platformOf", { p: P.label })}</span>
      </p>
      <p className="vh-v-word"><i aria-hidden className={TONE[s]} />{tp(`status.${s}`)}</p>
      <p className="vh-v-say">{t(`say.${s}`)}</p>
      {car.note ? <p className="vh-v-note">{car.note}</p> : null}
      <ul className="vh-caps" aria-label={t("functions")}>
        {CAPS.map((k, i) => {
          const st = car.capabilities[k];
          return st ? (
            <li key={k} className={i < lit ? "on" : "wait"}>
              <span>{tp(`capLabels.${k}`)}</span>
              <Mark tone={CAP_TONE[st]}>{tp(`capStatus.${st}`)}</Mark>
            </li>
          ) : (
            <li key={k} className="unlisted">
              <span>{tp(`capLabels.${k}`)}</span>
              <span className="status out"><b>{t("notListedYet")}</b></span>
            </li>
          );
        })}
      </ul>
      {s === "supported" ? null : (
        <div className={`notice${s === "research" || s === "detection" || s === "planned" ? "" : " warn"}`}>
          <span className="tag">
            {s === "wip" ? t("warnWipTag") : s === "detection" ? t("warnDetectionTag") : s === "research" || s === "planned" ? t("warnResearchTag") : t("warnTestingTag")}
          </span>
          <span>{s === "wip" ? t("warnWip") : s === "detection" ? t("warnDetection") : s === "research" || s === "planned" ? t("warnResearch") : t("warnTesting")}</span>
        </div>
      )}
      {P.testedAgainst.length || car.research?.length ? (
        <div className="vh-v-more">
          {P.testedAgainst.length ? (
            <div>
              <h3>{t("testedAgainst")}</h3>
              <ul>{P.testedAgainst.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          ) : null}
          {car.research?.length ? (
            <div>
              <h3>{t("beingWorked")}</h3>
              <ul>{car.research.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="vh-v-act">
        {s === "supported" ? (
          <>
            <Link className="btn primary" href="/download">{t("download")}</Link>
            <Link className="btn secondary" href="/docs/getting-started">{t("gettingStarted")}</Link>
          </>
        ) : (
          <>
            <Link className="btn secondary" href="/docs/supported-vehicles">{t("howVerified")}</Link>
            <a className="btn secondary" href={`${site.repoUrl}/issues`} target="_blank" rel="noreferrer">{t("offerCar")}</a>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------- the matrix ---------------- */

export function CarMatrix() {
  const t = useTranslations("vehiclePage");
  const tp = useTranslations("platforms");
  const open = (id: string) => {
    history.replaceState(null, "", `#${id}`);
    window.dispatchEvent(new CustomEvent("hx-car", { detail: id }));
    const c = document.querySelector(".vh-checker");
    if (c) window.scrollTo({ top: c.getBoundingClientRect().top + scrollY - 80, behavior: RM() ? "auto" : "smooth" });
  };
  return (
    <>
      <div className="vh-mx-wrap rv">
        <table className="vh-mx">
          <thead>
            <tr>
              <th scope="col">{t("car")}</th>
              {CAPS.map((k) => <th scope="col" key={k}>{tp(`capLabels.${k}`)}</th>)}
              <th scope="col">{t("status")}</th>
            </tr>
          </thead>
          <tbody>
            {platformsInOrder.flatMap((p) => [
              <tr className="grp" key={p}>
                <td colSpan={CAPS.length + 2}>
                  {platformMeta[p].label}
                  <span className="label">{t("platformOf", { p: tp(`status.${platformMeta[p].status}`) })}</span>
                </td>
              </tr>,
              ...vehicles
                .filter((v) => v.platform === p)
                .map((v) => {
                  const id = vehicleAnchor(v);
                  return (
                    <tr key={id}>
                      <td>
                        <button type="button" className="vh-row" onClick={() => open(id)} aria-label={t("openRow", { car: `${v.manufacturer} ${v.model}`, status: tp(`status.${v.status}`) })}>
                          <span className="mm">{carName(v)}</span>
                          <span className="mk2">{v.manufacturer} · {t(`pt.${v.powertrain}`)}</span>
                        </button>
                      </td>
                      {CAPS.map((k) => {
                        const st = v.capabilities[k];
                        return (
                          <td key={k}>
                            {st ? (
                              <><span className={`vh-sq ${CAP_TONE[st]}`} aria-hidden /><span className="sr-only">{tp(`capStatus.${st}`)}</span></>
                            ) : (
                              <><span className="dash" aria-hidden>–</span><span className="sr-only">{t("notListed")}</span></>
                            )}
                          </td>
                        );
                      })}
                      <td><Mark tone={TONE[v.status]}>{tp(`status.${v.status}`)}</Mark></td>
                    </tr>
                  );
                }),
            ])}
          </tbody>
        </table>
      </div>
      <div className="vh-mx-legend">
        {(["supported", "partial", "in-progress", "not-verified", "none"] as CapStatus[]).map((s) => (
          <span key={s}><i className={`vh-sq ${CAP_TONE[s]}`} aria-hidden />{tp(`capStatus.${s}`)}</span>
        ))}
        <span><span className="dash" aria-hidden>–</span>{t("notListed")}</span>
      </div>
    </>
  );
}

/* ---------------- service modes ---------------- */

function useSpringOpen() {
  const ref = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring | null>(null);
  const tick = useRef<Ticker | null>(null);
  return {
    ref,
    toggle(open: boolean) {
      const box = ref.current;
      if (!box) return;
      const from = box.getBoundingClientRect().height;
      box.style.height = "auto";
      const full = box.scrollHeight;
      const s = (spring.current ??= new Spring(from, { response: 0.34, damping: 1 }));
      s.x = from;
      s.t = open ? full : 0;
      box.style.height = `${from}px`;
      if (RM()) {
        s.snap(s.t);
        box.style.height = open ? "auto" : "0px";
        return;
      }
      tick.current ??= (dt) => {
        s.step(dt);
        box.style.height = `${Math.max(0, s.x)}px`;
        if (s.rest) {
          box.style.height = s.t ? "auto" : "0px";
          return false;
        }
        return true;
      };
      run(tick.current);
    },
  };
}

function ServiceRow({ k, module, status, i }: { k: string; module: string; status: ServiceStatus; i: number }) {
  const tp = useTranslations("platforms");
  const [open, setOpen] = useState(false);
  const { ref: detRef, toggle } = useSpringOpen();
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`vh-sd${i}`}
        onClick={() => {
          setOpen(!open);
          toggle(!open);
        }}
      >
        <span className="s">{tp(`service.${k}`)}</span>
        <span className="mod">{module}</span>
        <Mark tone={SVC_TONE[status]}>{tp(`serviceStatus.${status}`)}</Mark>
        <span className="pm" aria-hidden />
      </button>
      <div className="det" id={`vh-sd${i}`} ref={detRef}>
        <p>{tp(`serviceNotes.${k}`)}</p>
      </div>
    </li>
  );
}

export function ServiceList() {
  const t = useTranslations("vehiclePage");
  const groups = useMemo(() => {
    const out: { status: ServiceStatus; rows: typeof serviceFamilies }[] = [];
    for (const f of serviceFamilies) {
      const last = out[out.length - 1];
      if (last?.status === f.status) last.rows.push(f);
      else out.push({ status: f.status, rows: [f] });
    }
    return out;
  }, []);
  let i = 0;
  return (
    <div className="vh-svc rv">
      {groups.map((g) => (
        <div key={g.status}>
          <h3 className="grp">{t(`serviceGroups.${g.status}`)}</h3>
          <ul>
            {g.rows.map((f) => (
              <ServiceRow key={f.key} k={f.key} module={f.module} status={f.status} i={i++} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
