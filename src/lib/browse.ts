import { checkFit, isRelevant, type FitResult, type Selection } from "./fitment";
import { isWeak } from "./labels";
import type { Generation } from "./schema";
import type { ListItem } from "./slim";

export type Filters = { category: string; bolts: boolean; hideUnfit: boolean; search?: string };
export type Row = { i: ListItem; fit?: FitResult; cars?: string[] };

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9. ]+/g, "");
/** Every word has to appear somewhere in the title, brand or part number. */
function found(i: ListItem, search: string): boolean {
  const text = plain([i.title, i.section === "mods" ? `${i.brand} ${i.part_number ?? ""}` : ""].join(" "));
  return plain(search).split(" ").every((w) => text.includes(w));
}

/** What a section page lists. With no car, everything; with a car, only parts made for it. */
export function browse(items: ListItem[], cars: Generation[], car: Generation | null, sel: Selection, f: Filters): Row[] {
  return items
    .filter((i) => (!f.category || i.category === f.category) && (!f.bolts || i.fit_type === "direct"))
    .filter((i) => !f.search || found(i, f.search))
    .filter((i) => !car || isRelevant(i, car))
    .map((i): Row => car
      ? { i, fit: checkFit(i, car, sel) }
      : { i, cars: i.universal ? [] : cars.filter((g) => isRelevant(i, g)).map((g) => `${g.make} ${g.model}`) })
    // "Confirmed" also rules out parts with nothing better than a seller's word behind them.
    .filter((r) => !r.fit || !f.hideUnfit || (["fits", "some"].includes(r.fit.status) && !isWeak(r.i.confidence)));
}
