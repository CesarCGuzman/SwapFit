"use client";
import { checkFit } from "@/lib/fitment";
import { SECTION_LABEL } from "@/lib/labels";
import type { Generation, Item } from "@/lib/schema";
import { ItemList, byFit } from "./item-list";
import { useMyCar } from "./my-car";
import { VersionPicker, validSelection } from "./version-picker";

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
          const list = items.filter((i) => i.section === s).map((i) => ({ i, fit: checkFit(i, g, sel) })).sort(byFit);
          return (
            <section key={s} aria-labelledby={s}>
              <h2 id={s}>{SECTION_LABEL[s]}</h2>
              {!list.length && <p className="mt-3 text-soft">Nothing here yet. We only list parts once we have a source for the fit.</p>}
              <ItemList list={list} />
            </section>
          );
        })}
      </div>
    </>
  );
}
