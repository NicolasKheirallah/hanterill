import { getLocale, getTranslations } from "next-intl/server";
import { glossaryEntries, glossaryGroupKeys, glossaryGroups } from "@/lib/glossary";

/**
 * Renders the whole glossary as definition lists grouped by concern, driven by
 * `src/content/glossary.json` through `src/lib/glossary.ts`. One source for
 * the terms used across the docs and the surface UI, so a term cannot be
 * defined two different ways. The reader's locale picks the fields, so the
 * Swedish page renders Swedish definitions and group headings rather than
 * English data.
 */
export async function GlossaryList() {
  const locale = await getLocale();
  const t = await getTranslations("docs");
  const entries = glossaryEntries(locale);
  return (
    <div className="mx-gloss">
      {glossaryGroups.map((group) => {
        const rows = entries.filter((e) => e.group === group);
        return (
          <section key={group}>
            <h3>{t(`glossaryGroups.${glossaryGroupKeys[group]}`)}</h3>
            <dl className="mx-spec">
              {rows.map((e) => (
                <div key={e.term}>
                  <dt>
                    {e.term}
                    <span>{e.full}</span>
                  </dt>
                  <dd>{e.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </div>
  );
}
