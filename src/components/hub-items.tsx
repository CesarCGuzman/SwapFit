"use client";
import Link from "next/link";
import { checkFit } from "@/lib/fitment";
import { FIT_TYPE_LABEL, SECTION_LABEL, categoryLabel, usd } from "@/lib/labels";
import type { Generation, Item } from "@/lib/schema";
import { ConfidenceMark, FitMark } from "./marks";
import { useMyCar } from "./my-car";
import { VersionPicker, validSelection } from "./version-picker";

const ORDER = { fits: 0, some: 1, "not-confirmed": 2, "does-not-fit": 3 };

export function HubItems({ g, items }: { g: Generation; items: Item[] }) {
  const mine = useMyCar();
  const sel = validSelection(g, mine?.car === g.slug ? mine : null);
  return (
    <>
      <section aria-labelledby="version" className="border-y border-line bg-panel">
        <div className="wrap py-6">
          <h2 id="version" className="mb-3 text-2xl!">Which one do you have?</h2>
          <VersionPicker g={g} sel={sel} />
        </div>
      </section>
      <div className="wrap mt-12 space-y-14">
        {(Object.keys(SECTION_LABEL) as Item["section"][]).map((s) => {
          const list = items.filter((i) => i.section === s).map((i) => ({ i, fit: checkFit(i, g, sel) }));
          list.sort((a, b) => ORDER[a.fit.status] - ORDER[b.fit.status] || a.i.title.localeCompare(b.i.title));
          return (
            <section key={s} aria-labelledby={s}>
              <h2 id={s}>{SECTION_LABEL[s]}</h2>
              {!list.length && <p className="mt-3 text-soft">Nothing here yet. We only list parts once we have a source for the fit.</p>}
              <ul className="mt-4 divide-y divide-line border-y border-line empty:hidden">
                {list.map(({ i, fit }) => (
                  <li key={i.slug} className="grid gap-x-8 gap-y-3 py-5 md:grid-cols-[13rem_1fr_14rem]">
                    <FitMark status={fit.status} />
                    <div>
                      <h3><Link href={`/parts/${i.slug}/`} className="hover:underline">{i.title}</Link></h3>
                      <p className="mt-1 text-soft">{categoryLabel(i.category)}{i.sample && " (sample data)"}</p>
                      <p className="mt-2 max-w-prose">{i.summary}</p>
                    </div>
                    <div className="space-y-1.5">
                      <p className="font-semibold">{FIT_TYPE_LABEL[i.fit_type]}</p>
                      {i.required_parts?.map((p) => <p key={p.name}>Also needs: {p.name}</p>)}
                      <p><ConfidenceMark level={i.confidence} /></p>
                      {i.section === "mods" && i.price && <p>About {usd(i.price.usd)}</p>}
                      {i.safety_critical && <p className="font-semibold text-stop">Safety-critical part</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
