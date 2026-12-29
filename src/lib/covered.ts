import type { Generation } from "./schema";
import type { Covered } from "./picker";
export const toCovered = (list: Generation[]): Covered[] =>
  list.map((g) => ({ slug: g.slug, make: g.make, model: g.model, vpic: g.vpic_models, years: g.years }));
