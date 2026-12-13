// Generates crisp 2x DPR (3456x2088) Spec Grammar desktop-app mock screenshots
// for all 35 Hanterill app captures in public/assets/.
import { join } from "node:path";
import sharp from "sharp";

const OUT = join(process.cwd(), "public", "assets");
const W = 1728;
const H = 1044;

const C = {
  canvas: "#171717",
  studio: "#242424",
  ink: "#FFFFFF",
  muted: "#A6A6A6",
  hair: "rgba(255,255,255,0.14)",
  hairStrong: "rgba(255,255,255,0.28)",
  live: "#E8A93A",
  ok: "#63C68A",
  warn: "#E8B44A",
  fault: "#FF7A6E",
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function cellGridSvg() {
  let out = `<g transform="translate(80, 410)">`;
  const cols = 9, modW = 168, modH = 128, gapX = 12, gapY = 18;
  for (let m = 0; m < 27; m++) {
    const cx = (m % cols) * (modW + gapX);
    const cy = Math.floor(m / cols) * (modH + gapY);
    out += `<text x="${cx}" y="${cy + 14}" font-family="IBM Plex Mono, monospace" font-size="13" fill="${C.muted}">M${String(m + 1).padStart(2, "0")}</text>`;
    out += `<line x1="${cx}" y1="${cy + 22}" x2="${cx + modW}" y2="${cy + 22}" stroke="${C.hairStrong}" stroke-width="1"/>`;
    for (let c = 0; c < 4; c++) {
      const bx = cx + (c % 2) * 84;
      const by = cy + 30 + Math.floor(c / 2) * 44;
      const idx = m * 4 + c;
      const isExtreme = idx === 42 || idx === 77;
      const isSel = idx === 77;
      const shade = idx === 77 ? "#5E5E5E" : idx === 42 ? "#C8C8C8" : (idx % 5 === 0 ? "#4A4A4A" : "#353535");
      out += `<rect x="${bx}" y="${by}" width="78" height="38" fill="${shade}" stroke="${isSel ? C.live : isExtreme ? C.ink : "none"}" stroke-width="${isSel || isExtreme ? 2 : 0}"/>`;
      const v = (3.715 + ((idx * 7) % 11) * 0.001).toFixed(3);
      out += `<text x="${bx + 8}" y="${by + 24}" font-family="Instrument Sans, sans-serif" font-size="13" fill="${idx === 42 ? "#171717" : C.ink}">${v} V</text>`;
    }
  }
  out += `</g>`;
  return out;
}

function waveSvg(color = C.ink, pts = "0,220 120,210 240,180 360,120 480,140 600,90 720,105 840,70 960,85 1080,60 1200,72 1320,54 1440,64 1568,48") {
  return `<g transform="translate(80, 440)">
    <line x1="0" y1="0" x2="1568" y2="0" stroke="${C.ink}" stroke-width="1"/>
    <line x1="0" y1="80" x2="1568" y2="80" stroke="${C.hair}" stroke-width="1"/>
    <line x1="0" y1="160" x2="1568" y2="160" stroke="${C.hair}" stroke-width="1"/>
    <line x1="0" y1="240" x2="1568" y2="240" stroke="${C.hair}" stroke-width="1"/>
    <line x1="0" y1="320" x2="1568" y2="320" stroke="${C.hairStrong}" stroke-width="1"/>
    <polyline fill="none" stroke="${color}" stroke-width="2.5" points="${pts}"/>
    <circle cx="1568" cy="${pts.split(" ").pop().split(",")[1]}" r="5" fill="${C.live}"/>
  </g>`;
}

function tableSvg(rows) {
  let out = `<g transform="translate(80, 430)">`;
  out += `<line x1="0" y1="0" x2="1568" y2="0" stroke="${C.ink}" stroke-width="1"/>`;
  rows.forEach(([k, v, m], i) => {
    const y = 44 + i * 64;
    out += `<text x="0" y="${y}" font-family="Instrument Sans, sans-serif" font-size="22" fill="${C.ink}">${esc(k)}</text>`;
    if (m) {
      out += `<text x="920" y="${y}" font-family="IBM Plex Mono, monospace" font-size="18" fill="${C.muted}">${esc(m)}</text>`;
    }
    out += `<text x="1568" y="${y}" text-anchor="end" font-family="Instrument Sans, sans-serif" font-size="22" fill="${C.muted}">${esc(v)}</text>`;
    out += `<line x1="0" y1="${y + 22}" x2="1568" y2="${y + 22}" stroke="${C.hair}" stroke-width="1"/>`;
  });
  out += `</g>`;
  return out;
}

function stepsSvg() {
  const names = ["Link", "Discovery", "Routing", "Identity", "Modules"];
  let out = `<g transform="translate(80, 440)">`;
  names.forEach((n, i) => {
    const x = i * 316;
    out += `<rect x="${x}" y="0" width="300" height="4" fill="${i < 4 ? C.ink : C.live}"/>`;
    out += `<text x="${x}" y="34" font-family="Instrument Sans, sans-serif" font-size="18" fill="${i < 4 ? C.ink : C.live}">${n}</text>`;
  });
  out += `</g>`;
  return out + tableSvg([
    ["Interface", "en5 · 169.254.42.18", "DoIP UDP 13400"],
    ["Gateway", "CEM · 0x1001 · Connected", "ISO 13400-2"],
    ["Vehicle", "2023 Polestar 2 LRDM (CMA)", "YS3ED49E0P1000000"],
    ["Responding ECUs", "36 of 49 answered", "UDS 0x22 / 0x19"],
  ]);
}

const SPECS = [
  { file: "overview", tab: 0, title: "Vehicle overview", fig1: "94.2", u1: "%", l1: "Battery state of health", fig2: "36 / 49", u2: "", l2: "Modules answered", body: () => tableSvg([
    ["High-voltage battery", "401.8 V · 11 mV spread", "BECM · 0x7E4"],
    ["12 V battery", "12.8 V · 14 mA sleep draw", "BMS · 0x7E2"],
    ["Active fault codes", "0 active · 2 stored", "UDS 0x19"],
    ["Last inspection", "Today 09:02 · Mock mode", "Local session"],
  ])},
  { file: "battery-health", tab: 1, title: "Battery health", fig1: "94.2", u1: "%", l1: "State of health (BECM)", fig2: "70.7", u2: "kWh", l2: "Estimated usable capacity", body: () => tableSvg([
    ["Pack voltage", "401.8 V", "BECM · 0x7E4"],
    ["Cell group spread", "11 mV (3.715 to 3.726 V)", "108 cell groups"],
    ["Pack temperature", "21.4 to 22.8 °C", "27 modules"],
    ["DC fast-charge share", "18 % of total throughput", "BECM counter"],
  ])},
  { file: "battery-health-2", tab: 1, title: "Battery modules", fig1: "27", u1: "modules", l1: "4 cell groups per module", fig2: "1.4", u2: "°C", l2: "Thermal delta", body: () => tableSvg([
    ["Module 01 to 09", "3.718 to 3.724 V · 21.6 °C", "Balanced"],
    ["Module 10 to 18", "3.716 to 3.725 V · 22.1 °C", "Balanced"],
    ["Module 19 to 27", "3.715 to 3.726 V · 22.4 °C", "Balanced"],
    ["Coolant inlet / outlet", "20.8 °C / 21.9 °C", "Thermal loop"],
  ])},
  { file: "cell-map", tab: 1, title: "Cell voltage map", fig1: "108", u1: "groups", l1: "Measured cell groups", fig2: "11", u2: "mV", l2: "Highest minus lowest", body: cellGridSvg },
  { file: "cell-map2", tab: 1, title: "Cell deviation map", fig1: "-6", u1: "mV", l1: "Selected group M20·2", fig2: "+5", u2: "mV", l2: "Maximum positive offset", body: cellGridSvg },
  { file: "charge-history", tab: 1, title: "Charging history", fig1: "18", u1: "%", l1: "DC fast-charge share", fig2: "12,480", u2: "kWh", l2: "Lifetime energy throughput", body: () => tableSvg([
    ["AC charging energy", "10,234 kWh (82 %)", "OBC · 0x7E5"],
    ["DC rapid charging energy", "2,246 kWh (18 %)", "BECM · 0x7E4"],
    ["Peak DC charge power", "148.6 kW recorded", "400 V pack"],
    ["Charge port temperature", "24.0 °C · normal", "OBC sensor"],
  ])},
  { file: "12v-battery-level", tab: 1, title: "12 V battery", fig1: "12.8", u1: "V", l1: "Resting voltage", fig2: "89", u2: "%", l2: "State of charge (BMS)", body: () => waveSvg(C.ok, "0,180 200,178 400,182 600,175 800,176 1000,174 1200,172 1400,170 1568,170") },
  { file: "12v-sleep-draw", tab: 1, title: "12 V sleep draw", fig1: "14", u1: "mA", l1: "8-hour resting average", fig2: "22", u2: "mA", l2: "Peak wake pulse", body: () => waveSvg(C.ink, "0,40 160,48 280,140 420,270 600,274 840,272 1080,275 1320,274 1568,274") },
  { file: "parasitic-draw", tab: 1, title: "Parasitic drain check", fig1: "14", u1: "mA", l1: "Current quiescent draw", fig2: "Pass", u2: "", l2: "Below 25 mA threshold", body: () => waveSvg(C.warn, "0,50 180,55 320,190 500,260 720,262 960,258 1240,260 1568,260") },
  { file: "dtc-current", tab: 2, title: "Current fault codes", fig1: "0", u1: "active", l1: "Active faults across 36 ECUs", fig2: "2", u2: "stored", l2: "Historical entries", body: () => tableSvg([
    ["U0140-00 · Lost comm with CEM", "Stored · 41,208 km", "TCAM · 0x761"],
    ["B1A55-13 · Cabin temp sensor open", "Stored · 39,810 km", "CCM · 0x733"],
    ["BECM · High-voltage battery", "0 faults", "0x7E4"],
    ["BCM · Brake control module", "0 faults", "0x760"],
  ])},
  { file: "dtc-history", tab: 2, title: "Fault code history", fig1: "2", u1: "stored", l1: "Saved freeze-frame records", fig2: "36", u2: "ECUs", l2: "Scanned via UDS 0x19", body: () => tableSvg([
    ["U0140-00 · TCAM", "Freeze-frame: 12.6 V · 18 °C", "0x761"],
    ["B1A55-13 · CCM", "Freeze-frame: 13.8 V · 14 °C", "0x733"],
    ["Write boundary", "Clear requires hold-to-confirm", "Read-only"],
  ])},
  { file: "fault-codes", tab: 2, title: "Module fault scan", fig1: "36", u1: "answered", l1: "Responding modules", fig2: "1.8", u2: "s", l2: "Total DoIP scan time", body: () => tableSvg([
    ["CEM · Central Electronic Module", "OK · 0 faults", "0x726"],
    ["BECM · Battery Energy Control", "OK · 0 faults", "0x7E4"],
    ["IHU · Infotainment Head Unit", "OK · 0 faults", "0x7D0"],
    ["TCAM · Telematics Module", "1 stored", "0x761"],
  ])},
  { file: "fault-codes-2", tab: 2, title: "Freeze-frame details", fig1: "41,208", u1: "km", l1: "Odometer at capture", fig2: "12.6", u2: "V", l2: "Supply voltage", body: () => tableSvg([
    ["Fault code", "U0140-00 (Stored)", "TCAM · 0x761"],
    ["Ambient temperature", "18.0 °C", "DID 0xDD08"],
    ["Occurrence counter", "1", "UDS 0x19 06"],
    ["Status mask", "0x28 · confirmed, not active", "ISO 14229"],
  ])},
  { file: "connections", tab: 0, title: "Vehicle connection", fig1: "DoIP", u1: "13400", l1: "Wired Ethernet transport", fig2: "3.4", u2: "ms", l2: "Gateway round-trip", body: stepsSvg },
  { file: "did-explorer", tab: 2, title: "DID explorer", fig1: "0xDD02", u1: "", l1: "Selected identifier", fig2: "62 DD 02", u2: "", l2: "Positive UDS response", body: () => tableSvg([
    ["0xF190 · Vehicle Identification Number", "YS3ED49E0P1000000", "CEM · 0x726"],
    ["0xDD02 · Battery State of Health", "94.2 % (24 CC)", "BECM · 0x7E4"],
    ["0x4803 · Cell Voltage Spread", "11 mV (00 0B)", "BECM · 0x7E4"],
    ["0xF188 · Software Part Number", "32357891 AA", "BECM · 0x7E4"],
  ])},
  { file: "drive-units", tab: 3, title: "Drive units", fig1: "38.0", u1: "°C", l1: "Front inverter temperature", fig2: "41.5", u2: "°C", l2: "Rear inverter temperature", body: () => tableSvg([
    ["Front motor stator temp", "44.0 °C", "IEDM · 0x7E1"],
    ["Rear motor stator temp", "46.5 °C", "ERAD · 0x7E3"],
    ["DC bus voltage", "401.6 V", "Live 4 Hz"],
    ["Torque request", "0.0 Nm · parked", "VDDM"],
  ])},
  { file: "drive-unit-telemetry", tab: 3, title: "Drive unit telemetry", fig1: "401.8", u1: "V", l1: "HV bus voltage", fig2: "-18.4", u2: "A", l2: "Pack current", body: () => waveSvg(C.ink) },
  { file: "drive-units-use", tab: 3, title: "Drive unit usage", fig1: "42,180", u1: "km", l1: "Odometer", fig2: "19.4", u2: "kWh/100km", l2: "Lifetime average", body: () => tableSvg([
    ["Front drive unit active", "61 % of distance", "Dual Motor"],
    ["Rear drive unit active", "100 % of distance", "Primary"],
    ["Regenerative braking recovered", "2,890 kWh", "BECM"],
  ])},
  { file: "driving-display", tab: 3, title: "Driving display", fig1: "72", u1: "%", l1: "State of charge", fig2: "401.8", u2: "V", l2: "Pack voltage", body: () => waveSvg(C.live, "0,240 200,220 400,190 600,130 800,145 1000,110 1200,120 1400,90 1568,96") },
  { file: "heat-pump", tab: 3, title: "Thermal & heat pump", fig1: "21.8", u1: "°C", l1: "Battery coolant", fig2: "7.2", u2: "L/min", l2: "Coolant pump flow", body: () => waveSvg(C.ok, "0,200 220,195 440,175 660,160 880,152 1100,148 1320,146 1568,145") },
  { file: "ppi", tab: 0, title: "Pre-purchase inspection", fig1: "Pass", u1: "", l1: "Sample report verdict", fig2: "94.2", u2: "%", l2: "Battery SoH", body: () => tableSvg([
    ["Cell balance (108 groups)", "11 mV spread · Pass", "BECM"],
    ["12 V sleep draw", "14 mA · Pass", "BMS"],
    ["Active fault codes", "0 active · Pass", "36 ECUs"],
    ["Report integrity", "SHA-256 local export", "Signed"],
  ])},
  { file: "ppi-2", tab: 0, title: "Inspection · battery checks", fig1: "70.7", u1: "kWh", l1: "Usable capacity", fig2: "18", u2: "%", l2: "DC fast-charge ratio", body: () => tableSvg([
    ["Nominal vs estimated", "75.0 kWh / 70.7 kWh (94.3 %)", "Cross-check OK"],
    ["Cell voltage floor / ceiling", "3.715 V / 3.726 V", "11 mV spread"],
    ["Thermal spread at rest", "1.4 °C across 27 modules", "Normal"],
  ])},
  { file: "ppi-3", tab: 0, title: "Inspection · export", fig1: "PDF", u1: "+ JSON", l1: "Local evidence bundle", fig2: "0", u2: "bytes", l2: "Uploaded to cloud", body: () => tableSvg([
    ["Filename", "hanterill-ppi-2026-12-13.pdf", "Local disk"],
    ["VIN redaction", "Optional · toggle before export", "Privacy"],
    ["Raw UDS frames", "Included in JSON bundle", "Verifiable"],
  ])},
  { file: "service-routines", tab: 4, title: "Service functions", fig1: "5", u1: "routines", l1: "Beta routines gated by hold", fig2: "Read", u2: "only", l2: "Default session state", body: () => tableSvg([
    ["Electronic parking brake (EPB)", "Service mode · Hold to confirm", "BCM · Beta"],
    ["Steering angle sensor", "Calibration · Hold to confirm", "SAS · Beta"],
    ["12 V battery reset", "BMS counter · Hold to confirm", "BMS · Beta"],
    ["ECU flashing & coding", "Deliberately refused", "Blocked"],
  ])},
  { file: "service-routines-2", tab: 4, title: "Hold to confirm", fig1: "1.1", u1: "s", l1: "Hold required to commit write", fig2: "0", u2: "writes", l2: "Sent automatically", body: () => tableSvg([
    ["Target routine", "Clear stored DTCs (UDS 0x14)", "TCAM · 0x761"],
    ["Pre-check", "Vehicle parked · ignition on", "Verified"],
    ["Safety guarantee", "Releasing early cancels write", "Spec Grammar"],
  ])},
  { file: "reset-module", tab: 4, title: "Module reset", fig1: "0x11", u1: "UDS", l1: "ECUReset (soft reset only)", fig2: "Ask", u2: "first", l2: "Explicit hold confirmation", body: () => tableSvg([
    ["Supported target", "TCAM / IHU soft restart", "Beta"],
    ["Hard / bootloader reset", "Disabled for safety", "Refused"],
    ["Session log", "Every write timestamped locally", "Evidence"],
  ])},
  { file: "build-configuration", tab: 0, title: "Build configuration", fig1: "CMA", u1: "BEV", l1: "Vehicle platform", fig2: "2023", u2: "MY", l2: "Model year", body: () => tableSvg([
    ["Battery pack", "78 kWh · 108 cell groups (27×4)", "Long Range"],
    ["Drivetrain", "Dual Motor AWD (300 kW)", "IEDM + ERAD"],
    ["Heat pump", "Installed · Plus pack", "CCM"],
  ])},
  { file: "vehicle-info", tab: 0, title: "Vehicle identity", fig1: "36", u1: "ECUs", l1: "Catalogued modules answering", fig2: "CMA", u2: "", l2: "Architecture", body: () => tableSvg([
    ["VIN", "YS3ED49E0P1000000", "DID 0xF190"],
    ["Model", "Polestar 2 Long Range Dual Motor", "2023"],
    ["Software baseline", "P3.1.9 · IHU verified", "Inventory"],
  ])},
  { file: "vehicle-info-2", tab: 0, title: "Firmware inventory", fig1: "36", u1: "records", l1: "Software part numbers read", fig2: "UDS", u2: "0x22", l2: "Read-only query", body: () => tableSvg([
    ["BECM · 0x7E4", "32357891 AA", "Hardware 32291004"],
    ["CEM · 0x726", "32351102 AC", "Hardware 32280412"],
    ["IHU · 0x7D0", "32360442 AB", "Android Automotive"],
  ])},
  { file: "vehicle-entity", tab: 0, title: "DoIP entity", fig1: "0x1001", u1: "", l1: "Logical gateway address", fig2: "13400", u2: "port", l2: "ISO 13400 TCP/UDP", body: () => tableSvg([
    ["Entity IP", "169.254.18.12", "Link-local"],
    ["Routing activation", "0x00 · Default accepted", "DoIP"],
    ["Protocol version", "ISO 13400-2 (0x02)", "Verified"],
  ])},
  { file: "infotainment", tab: 3, title: "Infotainment (IHU)", fig1: "P3.1.9", u1: "", l1: "Installed software", fig2: "42", u2: "°C", l2: "SoC temperature", body: () => tableSvg([
    ["Module address", "0x7D0 · Ethernet", "IHU"],
    ["Uptime since wake", "00:14:22", "Live"],
    ["Display link", "OK · 0 dropped frames", "LVDS"],
  ])},
  { file: "ihu-update", tab: 3, title: "IHU software status", fig1: "Current", u1: "", l1: "Update state", fig2: "0", u2: "errors", l2: "Last OTA check", body: () => tableSvg([
    ["Active partition", "Slot A · P3.1.9", "IHU · 0x7D0"],
    ["Last update date", "2026-10-14", "Read-only"],
    ["Flashing via Hanterill", "Not supported (read-only)", "Boundary"],
  ])},
  { file: "tcam-gps", tab: 3, title: "Telematics & GPS (TCAM)", fig1: "11", u1: "sats", l1: "GNSS satellites locked", fig2: "-84", u2: "dBm", l2: "LTE signal", body: () => tableSvg([
    ["Backup battery", "3.92 V · OK", "TCAM · 0x761"],
    ["eCall status", "Ready · no faults", "Verified"],
    ["Sleep wake count", "0 unexpected wakes", "Normal"],
  ])},
  { file: "trip-computer", tab: 3, title: "Trip computer", fig1: "18.6", u1: "kWh", l1: "Average per 100 km", fig2: "42,180", u2: "km", l2: "Total odometer", body: () => tableSvg([
    ["Trip A", "342.4 km · 17.9 kWh/100km", "DIM"],
    ["Trip B", "4,120.0 km · 18.8 kWh/100km", "DIM"],
    ["Ambient temperature", "16.5 °C", "Sensor"],
  ])},
  { file: "settings", tab: 0, title: "Settings", fig1: "Dark", u1: "", l1: "Appearance (Spec Grammar)", fig2: "EN / SV", u2: "", l2: "Interface language", body: () => tableSvg([
    ["Network telemetry", "Disabled · 100% local", "Zero cloud"],
    ["Default session mode", "Read-only (writes ask first)", "Locked"],
    ["Export directory", "~/Documents/Hanterill", "Local disk"],
  ])},
];

const TABS = ["Overview", "Battery", "Faults", "Live", "Service"];

function renderSvg(spec) {
  const tabX = [260, 380, 480, 565, 640];
  const tabsSvg = TABS.map((name, i) => {
    const active = i === spec.tab;
    return `<text x="${tabX[i]}" y="46" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="18" font-weight="500" fill="${active ? C.ink : C.muted}">${name}</text>${
      active ? `<rect x="${tabX[i]}" y="69" width="${name.length * 9.8}" height="2" fill="${C.ink}"/>` : ""
    }`;
  }).join("");

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${W}" height="${H}" fill="${C.canvas}"/>
  <!-- Top App Bar -->
  <text x="80" y="47" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="24" font-weight="400" letter-spacing="-0.6" fill="${C.ink}">Hanterill</text>
  ${tabsSvg}
  <text x="1648" y="46" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="15" fill="${C.muted}">MOCK MODE · SAMPLE</text>
  <line x1="0" y1="72" x2="${W}" y2="72" stroke="${C.hair}" stroke-width="1"/>

  <!-- Page Header -->
  <text x="80" y="156" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="48" font-weight="400" letter-spacing="-1.6" fill="${C.ink}">${esc(spec.title)}</text>
  <text x="80" y="192" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="17" fill="${C.muted}">Checked 09:02 · 2023 Polestar 2 LRDM · Sample data, not a live vehicle reading</text>
  <line x1="80" y1="224" x2="1648" y2="224" stroke="${C.hair}" stroke-width="1"/>

  <!-- Primary Figure Pair -->
  <text x="80" y="330" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="92" font-weight="400" letter-spacing="-3.2" fill="${C.ink}">${esc(spec.fig1)}<tspan font-size="40" dx="8">${esc(spec.u1)}</tspan></text>
  <text x="80" y="366" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="18" fill="${C.muted}">${esc(spec.l1)}</text>

  <text x="720" y="330" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="92" font-weight="400" letter-spacing="-3.2" fill="${C.ink}">${esc(spec.fig2)}<tspan font-size="40" dx="8">${esc(spec.u2)}</tspan></text>
  <text x="720" y="366" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="18" fill="${C.muted}">${esc(spec.l2)}</text>

  <!-- Main Instrument -->
  ${spec.body()}

  <!-- Fixed App Footer Status Bar -->
  <rect x="0" y="${H - 52}" width="${W}" height="52" fill="${C.studio}"/>
  <line x1="0" y1="${H - 52}" x2="${W}" y2="${H - 52}" stroke="${C.hair}" stroke-width="1"/>
  <rect x="80" y="${H - 31}" width="10" height="10" fill="${C.ok}"/>
  <text x="102" y="${H - 21}" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="15" font-weight="500" fill="${C.ink}">Connected (Mock)</text>
  <text x="270" y="${H - 21}" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="15" fill="${C.muted}">2023 Polestar 2 LRDM · 36 of 49 ECUs</text>
  <text x="1648" y="${H - 21}" text-anchor="end" font-family="Instrument Sans, Helvetica Neue, Arial, sans-serif" font-size="15" fill="${C.muted}">Sample data · Writes ask first</text>
</svg>`;
}

for (const spec of SPECS) {
  const svg = renderSvg(spec);
  await sharp(Buffer.from(svg))
    .resize(3456, 2088)
    .png({ compressionLevel: 9 })
    .toFile(join(OUT, `${spec.file}.png`));
}
console.log(`Generated ${SPECS.length} Spec Grammar mock screenshots (3456x2088) in public/assets/`);
