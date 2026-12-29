"use client";
import { checkFit, isRelevant } from "@/lib/fitment";
import { CONFIDENCE_LABEL, carName, isWeak } from "@/lib/labels";
import type { Generation, Item } from "@/lib/schema";
import { ConfidenceMark, FitMark } from "./marks";
import { AddToBuild } from "./my-build";
import { saveMyCar, useMyCar } from "./my-car";
import { VersionPicker, validSelection } from "./version-picker";

/** The big answer at the top of a part page, for the visitor's own car. */
export function MyFit({ item, cars }: { item: Item; cars: Generation[] }) {
  const mine = useMyCar();
  const g = cars.find((c) => c.slug === mine?.car) ?? cars.find((c) => isRelevant(item, c)) ?? cars[0];
  const sel = validSelection(g, mine?.car === g.slug ? mine : null);
  const fit = checkFit(item, g, sel);
  const trim = g.trims.find((t) => t.slug === sel.trim)?.name;
  return (
    <section aria-label="Does it fit your car?" className="border-y border-line bg-panel">
      <div className="wrap grid gap-6 py-6 lg:grid-cols-[1fr_1.4fr] lg:items-start">
        <div role="status">
          <FitMark status={fit.status} confidence={item.confidence} big />
          <p className="mt-2">{sel.year ? `${sel.year} ${g.make} ${g.model}` : carName(g)}{trim ? ` ${trim}` : ""}</p>
          {(fit.status === "fits" || fit.status === "some") && <p className="mt-1"><ConfidenceMark level={item.confidence} />{isWeak(item.confidence) && `. ${CONFIDENCE_LABEL[item.confidence].meaning}`}</p>}
          {fit.status === "some" && <p className="mt-1">Choose your year, trim and engine for a straight answer.</p>}
          {fit.notes.map((n) => <p key={n} className="mt-1">{n}</p>)}
          {fit.status === "not-confirmed" && !fit.notes.length && <p className="mt-1">We have no source for this version. That does not mean it won&apos;t fit; ask the maker first.</p>}
          {!item.sample && <AddToBuild item={item} g={g} sel={sel} />}
        </div>
        <div className="space-y-3">
          <label className="block">Your car
            <select className="field" value={g.slug} onChange={(e) => saveMyCar({ car: e.target.value })}>
              {cars.map((c) => <option key={c.slug} value={c.slug}>{carName(c)}</option>)}
            </select>
          </label>
          <VersionPicker g={g} sel={sel} />
        </div>
      </div>
    </section>
  );
}
