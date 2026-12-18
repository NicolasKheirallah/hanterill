import { vehicles, platformMeta, statusMeta, type Platform } from "@/lib/vehicles";
import { cn } from "@/lib/cn";
import { toneText } from "./tone";

// English labels for docs (English-only for now); the marketing site reads
// these from the message catalog. When docs gain Swedish this should move there.
const STATUS_LABEL: Record<string, string> = {
  supported: "Supported",
  partial: "Partial",
  testing: "Testing",
  wip: "WIP",
  research: "Research",
  detection: "Detection only",
  planned: "Planned",
};

const BLURB: Record<Platform, string> = {
  CMA: "Compact Modular Architecture. Polestar 2 is live-verified for the full read stack. The XC40/EX40 and C40/EC40 use the same catalogue and decoders but have not been live-verified.",
  SPA: "Scalable Product Architecture. SPA1 broadcast-frame decoders and hybrid pack topologies ship for CAN adapters, but the lane is provisional and no live DoIP scan is available yet.",
  SEA1: "Sustainable Experience Architecture, large-vehicle family. Polestar 4 battery, charging and drive-unit readings are live-verified but provisional; Zeekr 001 and 009 are recognised only and SEA1 signals are research-grade.",
  SEA2: "Sustainable Experience Architecture, compact family (Volvo EX30, Zeekr X, smart #1/#3). Research preview: only audited, quarantine-gated signals are readable and nothing is a fault verdict.",
  "PMA2+": "Next-generation SEA architecture (Zeekr 007 / 7X, smart #5). Detection only: recognised from the VIN, with no diagnostic content implemented.",
  SPA2: "Second-generation SPA. Read-only battery and fault-code support is in production, verified on a 2025 Polestar 3; capacity, fade and live polling are not covered.",
  SPA3: "Third-generation SPA (Volvo EX60 and later). Detection only: recognised by name, with no address map claimed.",
};

/**
 * Every vehicle on one platform, with the platform's own verified-support
 * status and each model's status shown side by side. Data comes from
 * src/lib/vehicles.ts; platform compatibility is never presented as support.
 */
export function PlatformSupport({ platform }: { platform: Platform }) {
  const meta = platformMeta[platform];
  const list = vehicles.filter((v) => v.platform === platform);

  return (
    <div className="my-5 overflow-hidden border border-line">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-bg-secondary px-4 py-3">
        <p className="plate text-[13px] text-text-primary">{meta.label}</p>
        <p
          className={cn(
            " text-[12px] ",
            toneText[statusMeta[meta.status].tone],
          )}
        >
          {STATUS_LABEL[meta.status] ?? meta.status}
        </p>
      </div>

      <p className="px-4 py-3 text-[13px] leading-relaxed text-text-muted">{BLURB[platform]}</p>

      {meta.testedAgainst.length > 0 ? (
        <p className="border-t border-line px-4 py-3 text-[12px] text-text-muted">
          Tested against: <span className="normal-case tracking-normal">{meta.testedAgainst.join(", ")}</span>
        </p>
      ) : null}

      {list.length ? (
        <table className="w-full border-collapse border-t border-line text-[13px]">
          <tbody>
            {list.map((v) => (
              <tr key={v.model} className="border-b border-line last:border-0">
                <td className="px-4 py-2 text-text-primary">{v.model}</td>
                <td className="px-4 py-2 text-text-muted">{v.powertrain}</td>
                <td
                  className={cn(
                    "px-4 py-2 text-right plate text-[12px]",
                    toneText[statusMeta[v.status].tone],
                  )}
                >
                  {STATUS_LABEL[v.status] ?? v.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </div>
  );
}
