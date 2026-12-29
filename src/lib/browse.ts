import { checkFit, isRelevant, type FitResult, type Selection } from "./fitment";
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
    .filter((r) => !r.fit || !f.hideUnfit || r.fit.status === "fits" || r.fit.status === "some");
}
