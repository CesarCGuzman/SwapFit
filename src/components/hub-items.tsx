"use client";
import { useState } from "react";
import { checkFit } from "@/lib/fitment";
import { SECTION_LABEL, categoryLabel } from "@/lib/labels";
import type { Generation, Item } from "@/lib/schema";
import type { ListItem } from "@/lib/slim";
import { ItemList, byFit } from "./item-list";
import { useMyCar } from "./my-car";
import { VersionPicker, validSelection } from "./version-picker";

export function HubItems({ g, items }: { g: Generation; items: ListItem[] }) {
  const mine = useMyCar();
  const sel = validSelection(g, mine?.car === g.slug ? mine : null);
  const [type, setType] = useState("");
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
          const all = items.filter((i) => i.section === s);
          const types = [...new Set(all.map((i) => i.category))].sort();
          const pick = all.length > 10 && types.length > 1;
          const list = all.filter((i) => !pick || !types.some((t) => t === type) || i.category === type).map((i) => ({ i, fit: checkFit(i, g, sel) })).sort(byFit);
          return (
            <section key={s} aria-labelledby={s}>
              <h2 id={s}>{SECTION_LABEL[s]}</h2>
              {pick && (
                <label className="mt-4 block sm:max-w-sm">Type of part
                  <select className="field" value={types.some((t) => t === type) ? type : ""} onChange={(e) => setType(e.target.value)}>
                    <option value="">All types ({all.length})</option>
                    {types.map((t) => <option key={t} value={t}>{categoryLabel(t)} ({all.filter((i) => i.category === t).length})</option>)}
                  </select>
                </label>
              )}
              {!list.length && <p className="mt-3 text-soft">Nothing here yet. We only list parts once we have a source for the fit.</p>}
              <ItemList list={list} />
            </section>
          );
        })}
      </div>
    </>
  );
}
