import { checkFit, isRelevant, type FitResult, type Selection } from "./fitment";
import { isWeak } from "./labels";
import type { Generation, Item } from "./schema";

export type Filters = { category: string; bolts: boolean; hideUnfit: boolean };
export type Row = { i: Item; fit?: FitResult; cars?: string[] };

/** What a section page lists. With no car, everything; with a car, only parts made for it. */
export function browse(items: Item[], cars: Generation[], car: Generation | null, sel: Selection, f: Filters): Row[] {
  return items
    .filter((i) => (!f.category || i.category === f.category) && (!f.bolts || i.fit_type === "direct"))
    .filter((i) => !car || isRelevant(i, car))
    .map((i): Row => car
      ? { i, fit: checkFit(i, car, sel) }
      : { i, cars: i.universal ? [] : cars.filter((g) => isRelevant(i, g)).map((g) => `${g.make} ${g.model}`) })
    // "Confirmed" also rules out parts with nothing better than a seller's word behind them.
    .filter((r) => !r.fit || !f.hideUnfit || (["fits", "some"].includes(r.fit.status) && !isWeak(r.i.confidence)));
}
