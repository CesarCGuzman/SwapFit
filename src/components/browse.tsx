"use client";
import { useState } from "react";
import { browse } from "@/lib/browse";
import { carName, categoryLabel } from "@/lib/labels";
import type { Generation } from "@/lib/schema";
import type { ListItem } from "@/lib/slim";
import { ItemList, byFit } from "./item-list";
import { saveMyCar, useMyCar } from "./my-car";
import { VersionPicker, validSelection } from "./version-picker";

const PAGE = 40;

/** Every part in a section, narrowed to the visitor's car and what they are after. */
export function Browse({ items, cars, noun }: { items: ListItem[]; cars: Generation[]; noun: string }) {
  const mine = useMyCar();
  const [everyCar, setEveryCar] = useState(false);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [bolts, setBolts] = useState(false);
  const [hideUnfit, setHideUnfit] = useState(false);
  const g = (!everyCar && cars.find((c) => c.slug === mine?.car)) || null;
  const sel = g ? validSelection(g, mine) : {};
  const list = browse(items, cars, g, sel, { category, bolts, hideUnfit, search: search.trim() }).sort(byFit);
  const categories = [...new Set(items.map((i) => i.category))].sort();
  const filtered = Boolean(search.trim() || category || bolts || hideUnfit);

  return (
    <>
      <section aria-label="Filters" className="border-y border-line bg-panel">
        <div className="wrap space-y-3 py-6">
          {items.length > PAGE && (
            <label className="block">Search
              <input type="search" className="field" placeholder="Brand, part or part number" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Your car
              <select className="field" value={g?.slug ?? ""} onChange={(e) => {
                setEveryCar(!e.target.value);
                if (e.target.value && e.target.value !== mine?.car) saveMyCar({ car: e.target.value });
              }}>
                <option value="">All cars</option>
                {cars.map((c) => <option key={c.slug} value={c.slug}>{carName(c)}</option>)}
              </select>
            </label>
            <label>Type of part
              <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All types</option>
                {categories.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
              </select>
            </label>
          </div>
          {g && <VersionPicker g={g} sel={sel} />}
          <div className="flex flex-wrap gap-x-8">
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={bolts} onChange={(e) => setBolts(e.target.checked)} />Bolts on without extra parts</label>
            {g && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={hideUnfit} onChange={(e) => setHideUnfit(e.target.checked)} />Only parts confirmed to fit</label>}
          </div>
        </div>
      </section>
      <div className="wrap mt-8">
        <p role="status" className="font-semibold">{list.length} {list.length === 1 ? noun : `${noun}s`}{g ? ` for the ${sel.year ?? ""} ${g.make} ${g.model}`.replace("  ", " ") : ""}</p>
        {!list.length && <p className="mt-3 max-w-prose text-soft">{filtered ? "Nothing matches these filters." : "Nothing here yet. We only list parts once we have a source for the fit."}</p>}
        <ItemList list={list.slice(0, shown)} />
        {list.length > shown && <button className="btn mt-6" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button>}
      </div>
    </>
  );
}
