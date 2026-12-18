/**
 * Vehicle support data. "Platform compatibility" (Hanterill can reach the car over
 * DoIP) is not the same as "verified support" (functions are implemented and
 * checked). Status labels below always reflect verified support, never platform
 * membership. No completion percentages are invented.
 *
 * Synced against the app's 0.3.3 data: its README "Supported Vehicles &
 * Platforms" table, cma::architecture::PLATFORM_SUPPORT and the 2026-12-17/18
 * verification records. The app is the authority; when its support data
 * changes, update this file and the record list in
 * scripts/gates/check-vehicle-support.mjs.
 */

export type SupportStatus = "supported" | "partial" | "testing" | "wip" | "research" | "detection" | "planned";

type Tone = "ok" | "warning" | "info" | "muted";

// Label and note text for every status lives in the message catalog
// (platforms.status / platforms.statusNotes). Only the tone is structural.
export const statusMeta: Record<SupportStatus, { tone: Tone }> = {
  supported: { tone: "ok" },
  partial: { tone: "warning" },
  testing: { tone: "warning" },
  wip: { tone: "info" },
  research: { tone: "info" },
  detection: { tone: "muted" },
  planned: { tone: "muted" },
};

export type Capability =
  | "connection"
  | "ecu-discovery"
  | "dtc-scan"
  | "battery-soh"
  | "cell-potentials"
  | "live-data"
  | "service-routines";

export type CapStatus = "supported" | "partial" | "in-progress" | "not-verified" | "none";

// Capability names (platforms.capLabels) and status text (platforms.capStatus)
// are in the message catalog; only the tone is structural.
export const capStatusMeta: Record<CapStatus, { tone: Tone }> = {
  supported: { tone: "ok" },
  partial: { tone: "warning" },
  "in-progress": { tone: "info" },
  "not-verified": { tone: "info" },
  none: { tone: "muted" },
};

/** The architectures the app's PLATFORM_SUPPORT roster names. */
export type Platform = "CMA" | "SPA" | "SEA1" | "SEA2" | "PMA2+" | "SPA2" | "SPA3";

// Blurb text per platform is in the message catalog (platforms.blurbs).
// `testedAgainst` names the cars a platform has actually been exercised on.
// It is evidence, not a support claim: a combustion XC40 does not verify the
// electric XC40 Recharge, so these are listed apart from the vehicle rows.
export const platformMeta: Record<
  Platform,
  { label: string; status: SupportStatus; testedAgainst: string[] }
> = {
  CMA: {
    label: "CMA",
    status: "supported",
    testedAgainst: ["2023 Polestar 2 Long Range Dual Motor"],
  },
  SPA: {
    label: "SPA",
    status: "testing",
    testedAgainst: [],
  },
  SEA1: {
    label: "SEA1",
    status: "research",
    testedAgainst: [],
  },
  SEA2: {
    label: "SEA2",
    status: "research",
    testedAgainst: [],
  },
  "PMA2+": {
    label: "PMA2+",
    status: "detection",
    testedAgainst: [],
  },
  SPA2: {
    label: "SPA2",
    status: "partial",
    testedAgainst: ["2025 Polestar 3"],
  },
  SPA3: {
    label: "SPA3",
    status: "detection",
    testedAgainst: [],
  },
};

/**
 * Service families and their honest status. Names are the user-facing module
 * and service, never a request identifier. Status vocabulary:
 * - `beta`: the actuation routine ships behind an explicit confirmation, but
 *   it is experimental and the operator runs it at their own risk.
 * - `unrecovered`: the routine identifiers are not in any recovered data
 *   layer, so no build can transmit them.
 * - `refused`: deliberately not implemented.
 * Labels live in the message catalog (platforms.service.*); only the tone is
 * structural.
 */
export type ServiceStatus = "beta" | "unrecovered" | "refused";

export const serviceStatusMeta: Record<ServiceStatus, { tone: Tone }> = {
  beta: { tone: "warning" },
  unrecovered: { tone: "muted" },
  refused: { tone: "muted" },
};

export type ServiceFamily = {
  /** Stable key; the label is `platforms.service.<key>`. */
  key: string;
  /** The module the service targets, as it is named on the car. */
  module: string;
  status: ServiceStatus;
};

export const serviceFamilies: ServiceFamily[] = [
  { key: "epb", module: "Brake control module", status: "beta" },
  { key: "steering", module: "Steering angle sensor", status: "beta" },
  { key: "sri", module: "Driver information module", status: "beta" },
  { key: "battery12v", module: "Battery monitoring sensor", status: "beta" },
  { key: "tcam", module: "Telematics module", status: "beta" },
  { key: "climate", module: "Climate control module", status: "beta" },
  { key: "camera", module: "Camera and radar modules", status: "beta" },
  { key: "sunroof", module: "Central electronic module", status: "beta" },
  { key: "grille", module: "Engine control module", status: "beta" },
  { key: "usage", module: "Central electronic module (gateway)", status: "beta" },
  { key: "dpf", module: "Engine control module", status: "unrecovered" },
  { key: "aftertreatment", module: "Urea aftertreatment module", status: "unrecovered" },
  { key: "transmission", module: "Transmission control module", status: "unrecovered" },
  { key: "mildhybrid", module: "48 V battery module", status: "unrecovered" },
  { key: "generic", module: "Any module", status: "refused" },
];

export type VehicleSupport = {
  manufacturer: "Polestar" | "Volvo" | "Zeekr" | "Lynk & Co";
  model: string;
  platform: Platform;
  powertrain: "BEV" | "PHEV";
  status: SupportStatus;
  years: string;
  note?: string;
  capabilities: Partial<Record<Capability, CapStatus>>;
  research?: string[];
};

/**
 * An unread vehicle states every capability as `not-verified`. An absent key
 * would be indistinguishable from "not checked", and `none` would claim the
 * function is unavailable on a car nobody has read.
 */
const UNVERIFIED: Record<Capability, CapStatus> = {
  connection: "not-verified",
  "ecu-discovery": "not-verified",
  "dtc-scan": "not-verified",
  "battery-soh": "not-verified",
  "cell-potentials": "not-verified",
  "live-data": "not-verified",
  "service-routines": "not-verified",
};

/**
 * The 2023 Polestar 2 Long Range Dual Motor is the reference car. Its full
 * read stack is verified live (battery, fault codes, module inventory, live
 * capture); service routines remain unverified because the only start
 * attempts in the 2026-09-21 HIL record timed out.
 */
const POLESTAR2_VERIFIED: Record<Capability, CapStatus> = {
  connection: "supported",
  "ecu-discovery": "supported",
  "dtc-scan": "supported",
  "battery-soh": "supported",
  "cell-potentials": "supported",
  "live-data": "supported",
  "service-routines": "not-verified",
};

/**
 * SPA2's released slice is read-only battery and fault-code support, shared
 * from the 2025 Polestar 3 capture. Capacity, fade and live polling are not
 * established for SPA2 yet.
 */
const SPA2_SLICE: Record<Capability, CapStatus> = {
  connection: "supported",
  "ecu-discovery": "supported",
  "dtc-scan": "supported",
  "battery-soh": "partial",
  "cell-potentials": "partial",
  "live-data": "not-verified",
  "service-routines": "not-verified",
};

/**
 * Polestar 4 runs on the owner's car (2026-12-10 to 2026-12-13) verified the
 * battery, cell map, pack temperatures, charging, drive-unit and 12 V converter
 * readings. Fault-code scanning, live polling and service routines were not
 * exercised; battery state-of-health has no verdict on this model.
 */
const POLESTAR4_LIVE: Record<Capability, CapStatus> = {
  connection: "supported",
  "ecu-discovery": "partial",
  "dtc-scan": "not-verified",
  "battery-soh": "not-verified",
  "cell-potentials": "supported",
  "live-data": "not-verified",
  "service-routines": "not-verified",
};

const SPA_DECODERS = "SPA1 broadcast-frame decoders and pack topologies ship for CAN adapters, but the lane is provisional until a hybrid HIL campaign. No live DoIP scan is available yet.";

export const vehicles: VehicleSupport[] = [
  {
    manufacturer: "Polestar",
    model: "Polestar 2",
    platform: "CMA",
    powertrain: "BEV",
    status: "supported",
    years: "2021 to present",
    note: "Single- and dual-motor. 108-group under-floor battery layout (27 modules of 4 cell groups), plus the 96-group standard-range LFP layout on 2024 and newer single-motor cars. The reference car for the full read stack.",
    capabilities: POLESTAR2_VERIFIED,
  },
  {
    manufacturer: "Volvo",
    model: "XC40 Recharge / EX40",
    platform: "CMA",
    powertrain: "BEV",
    status: "testing",
    years: "2021 to present",
    note: "The CMA catalogue and decoders apply, but no XC40 or EX40 has been live-verified by Hanterill yet. Treat readings as provisional.",
    capabilities: UNVERIFIED,
    research: ["Live verification on a CMA electric Volvo"],
  },
  {
    manufacturer: "Volvo",
    model: "C40 Recharge / EC40",
    platform: "CMA",
    powertrain: "BEV",
    status: "testing",
    years: "2022 to present",
    note: "The CMA catalogue and decoders apply, but no C40 or EC40 has been live-verified by Hanterill yet. Treat readings as provisional.",
    capabilities: UNVERIFIED,
    research: ["Live verification on a CMA electric Volvo"],
  },
  {
    manufacturer: "Lynk & Co",
    model: "01 / 02 / 05",
    platform: "CMA",
    powertrain: "PHEV",
    status: "research",
    years: "2020 to present",
    note: "CMA/SEA family, plug-in hybrid and electric variants. Detection and registry entries only; no diagnostic content is implemented yet.",
    capabilities: UNVERIFIED,
    research: ["Model-to-platform mapping", "Diagnostic content"],
  },

  {
    manufacturer: "Volvo",
    model: "XC60 Recharge",
    platform: "SPA",
    powertrain: "PHEV",
    status: "testing",
    years: "2018 to present",
    note: `T8 plug-in hybrid. ${SPA_DECODERS}`,
    capabilities: UNVERIFIED,
    research: ["Hybrid HIL campaign", "Live DoIP verification"],
  },
  {
    manufacturer: "Volvo",
    model: "S60 / V60 Recharge",
    platform: "SPA",
    powertrain: "PHEV",
    status: "testing",
    years: "2019 to present",
    note: SPA_DECODERS,
    capabilities: UNVERIFIED,
    research: ["Hybrid HIL campaign", "Live DoIP verification"],
  },
  {
    manufacturer: "Volvo",
    model: "S90 / V90 Recharge",
    platform: "SPA",
    powertrain: "PHEV",
    status: "testing",
    years: "2018 to present",
    note: SPA_DECODERS,
    capabilities: UNVERIFIED,
    research: ["Hybrid HIL campaign", "Live DoIP verification"],
  },
  {
    manufacturer: "Volvo",
    model: "XC90 Recharge",
    platform: "SPA",
    powertrain: "PHEV",
    status: "testing",
    years: "2016 to present",
    note: SPA_DECODERS,
    capabilities: UNVERIFIED,
    research: ["Hybrid HIL campaign", "Live DoIP verification"],
  },

  {
    manufacturer: "Volvo",
    model: "EX30",
    platform: "SEA2",
    powertrain: "BEV",
    status: "research",
    years: "2024 to present",
    note: "SEA2 research preview. Only quarantine-gated research signals are readable; nothing is a fault verdict or everyday diagnostics yet.",
    capabilities: UNVERIFIED,
    research: ["Research preview signals"],
  },
  {
    manufacturer: "Polestar",
    model: "Polestar 4",
    platform: "SEA1",
    powertrain: "BEV",
    status: "partial",
    years: "2024 to present",
    note: "Live-verified on the owner's 2026 Polestar 4: all 110 cell voltages, 28 temperature sensors, charging, drive-unit and 12 V converter readings. Battery state-of-health and capacity are not established for this car; readings stay provisional and DTC scanning is not verified.",
    capabilities: POLESTAR4_LIVE,
    research: ["DTC scanning", "Live polling", "Variant matrix"],
  },
  {
    manufacturer: "Zeekr",
    model: "Zeekr 001",
    platform: "SEA1",
    powertrain: "BEV",
    status: "research",
    years: "2022 to present",
    note: "The 2024 restyling is recognised from its VIN, but no diagnostic content is implemented yet and no live capture has been verified.",
    capabilities: UNVERIFIED,
    research: ["Module map", "Battery reads"],
  },
  {
    manufacturer: "Zeekr",
    model: "Zeekr 009",
    platform: "SEA1",
    powertrain: "BEV",
    status: "research",
    years: "2022 to present",
    note: "SEA1 family, detection and registry entries only. No diagnostic content is implemented yet.",
    capabilities: UNVERIFIED,
    research: ["Sub-platform mapping"],
  },
  {
    manufacturer: "Zeekr",
    model: "Zeekr X",
    platform: "SEA2",
    powertrain: "BEV",
    status: "research",
    years: "2022 to present",
    note: "SEA2 family, detection and registry entries only. No diagnostic content is implemented yet.",
    capabilities: UNVERIFIED,
    research: ["Sub-platform mapping"],
  },

  {
    manufacturer: "Volvo",
    model: "EX90",
    platform: "SPA2",
    powertrain: "BEV",
    status: "testing",
    years: "2025 to present",
    note: "SPA2 battery and fault-code support is in production from the 2025 Polestar 3 capture, but no EX90 has been captured yet. Treat readings as provisional until verified on this model.",
    capabilities: UNVERIFIED,
    research: ["Live capture on an EX90"],
  },
  {
    manufacturer: "Volvo",
    model: "ES90",
    platform: "SPA2",
    powertrain: "BEV",
    status: "testing",
    years: "2026 to present",
    note: "SPA2 battery and fault-code support is in production from the 2025 Polestar 3 capture, but no ES90 has been captured yet. Treat readings as provisional until verified on this model.",
    capabilities: UNVERIFIED,
    research: ["Live capture on an ES90"],
  },
  {
    manufacturer: "Polestar",
    model: "Polestar 3",
    platform: "SPA2",
    powertrain: "BEV",
    status: "partial",
    years: "2024 to present",
    note: "Read-only SPA2 battery and fault-code slice, captured on a 2025 Polestar 3 (2025 and 2026 records). Exposes 46 battery channels and a voltage map. Capacity, fade, live polling and service routines are not established for SPA2 yet.",
    capabilities: SPA2_SLICE,
    research: ["Capacity and fade", "Live polling"],
  },
];

export const platformsInOrder: Platform[] = ["CMA", "SPA", "SEA1", "SEA2", "PMA2+", "SPA2", "SPA3"];

/** Stable DOM anchor for a vehicle row (deep links and the palette share it). */
export function vehicleAnchor(v: Pick<VehicleSupport, "manufacturer" | "model">) {
  return `${v.manufacturer}-${v.model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Coarse bucket used by the vehicles-page filter chips. */
export type SupportBucket = "tested" | "catalogued" | "exploring";

export function supportBucket(s: SupportStatus): SupportBucket {
  if (s === "supported" || s === "partial") return "tested";
  if (s === "testing") return "catalogued";
  return "exploring";
}
