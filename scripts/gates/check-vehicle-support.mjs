// Gate oracle: a vehicle may claim verified support only if a campaign record backs it.
//
// The rule is the site's own, from src/lib/vehicles.ts lines 4-5: "Status labels below
// always reflect verified support, never platform membership." The file then marks the
// XC40/EX40 and C40/EC40 rows `supported` while every other artefact says they are CMA
// catalogue only: the app README calls them "not live-verified", cma's model profile says
// "no XC40 has been read, so the list is an expectation", and docs/platform holds no
// campaign record for either. Two artefacts disagreed and nothing checked, which is how a
// label drifts from a fact into a claim.
//
// What this gate asserts, and what it deliberately does not:
//   * every row with status "supported" must name a vehicle that appears in
//     SUPPORTED_BY_RECORD below, and that map must be justified by a campaign record;
//   * no row outside that set may carry "supported" on a live-dependent capability;
//   * it does not read the app repo. A CI gate that reaches into a sibling checkout is a
//     gate that passes when the sibling is absent, so the record list is committed here
//     with the file it cites, and updating it is a deliberate edit with a source.
//
// Prints VEHICLE_SUPPORT_PASSED when all pass.

import { readFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = process.cwd();
const failures = [];
let passed = 0;
function expect(cond, name, detail) {
  if (cond) passed++;
  else failures.push(`${name}: ${detail}`);
}

// Vehicles with a live campaign record, each naming the record that justifies it.
// Adding an entry is a claim about evidence, so the citation is required.
// Updated for hanterill-app 0.3.3 (2026-12-18): Polestar 4 live runs on the
// owner's car (2026-12-10 to 12-13) and the 2025 Polestar 3 SPA2 captures.
const SUPPORTED_BY_RECORD = new Map([
  [
    "Polestar 2",
    "hanterill-app/docs/platform/live-vehicle-2026-09-21-hil.md (and the 09-02, 09-06, 09-20 HIL records)",
  ],
  [
    "Polestar 4",
    "hanterill-app/CHANGELOG.md (0.3.3: Polestar 4 battery, charging, drive-unit and 12 V converter runs on the owner's car, 2026-12-10 to 12-13)",
  ],
  [
    "Polestar 3",
    "hanterill-app/docs/research/platforms/spa2-capture-2026-12-17.md and hanterill-app/DID/SPA2/2026-12-17-state-a/README.md (2025 Polestar 3 SPA2 captures)",
  ],
]);

// `partial` is not a downgrade: supported-vehicles.mdx:6 defines it as verified on a real
// vehicle for core functions, and supportBucket() below files `partial` under the same
// "tested" chip as `supported`. A vehicle with no campaign record may carry neither.
const TESTED_LABELS = new Set(["supported", "partial"]);

// testAgainst entries that a record backs. A platform does not earn a tested label from a
// car nobody read, and a combustion model listed against a CMA platform is a claim about
// hardware the reference car does not have.
const EVIDENCED_TESTED_AGAINST = new Set([
  "2023 Polestar 2 Long Range Dual Motor",
  "2025 Polestar 3",
]);

// Per-vehicle capability grades, each citing the record that earns it. A shared constant
// cannot carry this: CMA_FULL marks live-data supported, and no live telemetry sample exists
// in any campaign record, so the flag is unearned on the one row everybody treats as correct.
// Grading per vehicle is what keeps the constant honest.
const UNVERIFIED = {
  connection: "not-verified",
  "ecu-discovery": "not-verified",
  "dtc-scan": "not-verified",
  "battery-soh": "not-verified",
  "cell-potentials": "not-verified",
  "live-data": "not-verified",
  "service-routines": "not-verified",
};

const EXPECTED_CAPABILITIES = new Map([
  [
    "Polestar 2",
    {
      grades: {
        connection: "supported",        // 09-20 §1: DoIP TCP + routing activation, first try
        "ecu-discovery": "supported",   // 09-20 §1: 44 planned / 36 present / 8 timeout
        "dtc-scan": "supported",        // 09-02: 27/34 answered, 976 records over 15 ECUs
        "battery-soh": "supported",     // 09-02: 16/16 BECM channels, SoH 90.02%
        "cell-potentials": "supported", // 09-02: 108/108 cells, 3 mV spread
        "live-data": "supported",       // 09-02:268 — bounded live capture 80/80 frames, recordings verified
        "service-routines": "not-verified", // 09-21 §2: the only two starts attempted both timed out
      },
      citation: "docs/platform/live-vehicle-2026-09-02.md (incl. :268 live capture), -09-20-hil.md, -09-21-hil.md",
    },
  ],
  [
    "Polestar 4",
    {
      grades: {
        connection: "supported",         // live runs on the owner's car, 2026-12-10 to 12-13
        "ecu-discovery": "partial",      // modules found by role (BECM, charger, drive units); no full inventory run recorded
        "dtc-scan": "not-verified",      // not exercised on the live car
        "battery-soh": "not-verified",   // no state-of-health verdict for this model
        "cell-potentials": "supported",  // 2026-12-11: all 110 cells read; CLI passed 2026-12-13
        "live-data": "not-verified",     // cell/temperature runners are on-demand; no live polling run recorded
        "service-routines": "not-verified",
      },
      citation: "hanterill-app/CHANGELOG.md (0.3.3, Polestar 4) and CHANGELOG_Nontech.md (2026-12-11 to 12-13 car runs)",
    },
  ],
  [
    "Polestar 3",
    {
      grades: {
        connection: "supported",         // 2025 Polestar 3 SPA2 DoIP captures (2025 and 2026-12-17 state A)
        "ecu-discovery": "supported",    // 60-address observed roster from the capture
        "dtc-scan": "supported",         // read-only fault-code slice in production for SPA2
        "battery-soh": "partial",        // 46-channel battery slice; no learned capacity or fade
        "cell-potentials": "partial",    // voltage map and 0x4806 cell block; SPA2 pack topology not established
        "live-data": "not-verified",     // no live polling in the released slice
        "service-routines": "not-verified",
      },
      citation: "hanterill-app/docs/research/platforms/spa2-capture-2026-12-17.md, DID/SPA2/2026-12-17-state-a/README.md, README.md SPA2 scope note",
    },
  ],
]);

// The three labels an unread vehicle may carry, per the platform owner's ruling: `none` says
// "not available", which nobody can know about a car that was never read, and an ABSENT key
// says even less. So a row with no campaign record must list all seven capabilities, each
// `not-verified` or `in-progress`, and `in-progress` is legal only on research-tier rows where
// it describes work underway rather than a vehicle result.
const ALL_CAPABILITIES = [
  "connection",
  "ecu-discovery",
  "dtc-scan",
  "battery-soh",
  "cell-potentials",
  "live-data",
  "service-routines",
];
const RESEARCH_STATUS = new Set(["research"]);

// Capabilities that only a live read can establish. A row that has never been read on a
// vehicle cannot call any of these "supported", however confidently its platform matches.
const LIVE_DEPENDENT = [
  "connection",
  "ecu-discovery",
  "dtc-scan",
  "battery-soh",
  "cell-potentials",
  "live-data",
];

// The file under check. The override exists so the gate can be run against a corrected
// copy without editing the site's data: a gate that has only ever been seen failing is a
// gate nobody has proved can pass.
const VEHICLES = process.env.GATE_VEHICLES_FILE
  ? process.env.GATE_VEHICLES_FILE
  : join(ROOT, "src/lib/vehicles.ts");
const source = await readFile(VEHICLES, "utf8");

// Parse the row objects: model/platform/status plus the capabilities reference name.
const rowPattern = /\{\s*manufacturer:\s*"([^"]+)",\s*model:\s*"([^"]+)",\s*platform:\s*"([^"]+)",[\s\S]*?status:\s*"([^"]+)",([\s\S]*?)\n  \},/g;
const capabilityConsts = new Map();
for (const m of source.matchAll(/const\s+(\w+):\s*(?:Record<Capability, CapStatus>|Partial<Record<Capability, CapStatus>>)\s*=\s*\{([\s\S]*?)\n\};/g)) {
  const [, name, body] = m;
  const caps = new Map();
  for (const c of body.matchAll(/"?([\w-]+)"?:\s*"([^"]+)"/g)) caps.set(c[1], c[2]);
  capabilityConsts.set(name, caps);
}

const rows = [];
for (const m of source.matchAll(rowPattern)) {
  const [, manufacturer, model, platform, status, tail] = m;
  const capName = (tail.match(/capabilities:\s*(\w+)/) || [])[1];
  rows.push({ manufacturer, model, platform, status, capName });
}

expect(rows.length >= 5, "vehicle rows parsed", `only ${rows.length} rows found, parser or data changed`);

// 1. every row labelled tested (supported OR partial) is backed by a campaign record
for (const row of rows.filter((r) => TESTED_LABELS.has(r.status))) {
  expect(
    SUPPORTED_BY_RECORD.has(row.model),
    `${row.status} row "${row.model}" has a campaign record`,
    `no record cited in SUPPORTED_BY_RECORD; src/lib/vehicles.ts:4-5 says a status label always reflects verified support, and 'partial' still renders under the tested chip (supportBucket, :305-309)`,
  );
}

// 2. a row with no record cannot mark a live-dependent capability "supported"
for (const row of rows) {
  if (SUPPORTED_BY_RECORD.has(row.model)) continue;
  const caps = capabilityConsts.get(row.capName) || new Map();
  for (const cap of LIVE_DEPENDENT) {
    if (caps.get(cap) === "supported") {
      expect(
        false,
        `"${row.model}" ${cap}`,
        "claimed supported on a vehicle with no campaign record; live-dependent capabilities cannot be inferred from platform membership",
      );
      break;
    }
  }
  passed++; // the row is clean
}

// 3. platform rows: a tested label and its testedAgainst entries must be evidenced
for (const m of source.matchAll(/(\w+): \{\s*label: "([^"]+)"[\s\S]*?status: "([^"]+)"[\s\S]*?testedAgainst: \[([^\]]*)\]/g)) {
  const [, key, label, status, testedRaw] = m;
  const tested = [...testedRaw.matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  // A platform carries a tested label only through a car that was actually read.
  const evidenced = tested.filter((t) => EVIDENCED_TESTED_AGAINST.has(t));
  if (TESTED_LABELS.has(status)) {
    expect(
      evidenced.length > 0,
      `platform ${key} "${status}"`,
      `labelled tested with no evidenced testedAgainst entry (has: ${JSON.stringify(tested)})`,
    );
  }
  for (const entry of tested) {
    expect(
      EVIDENCED_TESTED_AGAINST.has(entry),
      `platform ${key} testedAgainst "${entry}"`,
      "no campaign record backs this vehicle reading; a platform cannot inherit a test from an unread car",
    );
  }
}

// 4. capabilities: exact grades where a record exists, nothing tested where none does
for (const row of rows) {
  const expected = EXPECTED_CAPABILITIES.get(row.model);
  const actual = capabilityConsts.get(row.capName) || new Map();
  for (const cap of Object.keys(UNVERIFIED)) {
    const got = actual.get(cap) ?? "not-verified";
    if (expected) {
      const want = expected.grades[cap] ?? "not-verified";
      expect(got === want, `"${row.model}" ${cap} is ${want}`,
        `renders ${got}; expectation cites ${expected.citation}`);
    } else {
      // No tested label on an unread vehicle, and no `none` anywhere: it claims unavailability
      // where the honest statement is that we have not seen this car answer.
      expect(!TESTED_LABELS.has(got) && got !== "none", `"${row.model}" ${cap} claims no reading`,
        `renders ${got}; an unread vehicle may say not-verified, or in-progress on a research row`);
      // Only judge the vocabulary where the label is otherwise legal: a tested label on an
      // unread car is already the failure above, and reporting it twice buries the list.
      if (!TESTED_LABELS.has(got) && got !== "none" && !RESEARCH_STATUS.has(row.status)) {
        expect(got === "not-verified", `"${row.model}" ${cap} is uniformly not-verified`,
          `renders ${got} on a ${row.status} row; in-progress is for research-tier rows, where it means work underway rather than a vehicle result`);
      }
    }
  }
}

// 5. an unread row states all seven capabilities, so an absent key cannot mean the same thing
// as a stated one
for (const row of rows) {
  if (EXPECTED_CAPABILITIES.has(row.model)) continue;
  const caps = capabilityConsts.get(row.capName) || new Map();
  for (const cap of ALL_CAPABILITIES) {
    expect(caps.has(cap), `"${row.model}" states ${cap}`,
      "an absent capability key is indistinguishable from a stated one; list all seven");
  }
}

// 6. the record list stays a record list: an empty or absent citation is not evidence
for (const [model, citation] of SUPPORTED_BY_RECORD) {
  expect(citation.trim().length > 0 && /\.md/.test(citation), `record citation for "${model}"`, `"${citation}" does not name a file`);
}

// 7. the site's own rule sentence must still be in the file being checked
// Comment markers and line breaks sit inside the sentence, so match it flattened.
const flattened = source.replace(/\/\*\*/g, " ").replace(/\*\//g, " ").replace(/\n\s*\*\s*/g, " ").replace(/\s+/g, " ");
expect(
  /never platform membership/.test(flattened),
  "verified-support rule present",
  "the sentence this gate enforces is gone from src/lib/vehicles.ts; if the rule moved, move the gate",
);

if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  console.error(`vehicle support gate: ${passed} passed, ${failures.length} failed`);
  process.exit(1);
}
console.log(`vehicle support gate: ${passed} passed`);
console.log("VEHICLE_SUPPORT_PASSED");
