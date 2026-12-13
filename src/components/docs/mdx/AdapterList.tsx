import { getTranslations } from "next-intl/server";
import "./adapter-list.css";

/**
 * The adapters that actually work, and the ones that do not.
 *
 * This is the first pre-purchase question for a passive-cable product. The
 * list is deliberately short and specific rather than "any USB Ethernet
 * adapter": anything with a chipset that terminates the link is the wrong
 * part. One component for every surface that tells the story — the docs
 * hardware page, the download page and the troubleshooting page — all reading
 * the `adapters` message namespace, so the list cannot drift between them.
 */
export async function AdapterList() {
  const t = await getTranslations("adapters");

  const works = t.raw("works") as string[];
  const avoid = t.raw("avoid") as string[];

  return (
    <div className="adl">
      <p className="adl-l">{t("worksLabel")}</p>
      <ul>
        {works.map((w) => (
          <li key={w} className="ok">{w}</li>
        ))}
      </ul>
      <p className="adl-l">{t("avoidLabel")}</p>
      <ul>
        {avoid.map((a) => (
          <li key={a} className="no">{a}</li>
        ))}
      </ul>
      <p className="adl-why">{t("why")}</p>
    </div>
  );
}
