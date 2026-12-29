import type { Generation, Item } from "./schema";
import { configurations, matches } from "./fitment";

/** Load-rating warnings for wheel and tire setups. Unknown always warns. */
export function tireLoadWarnings(item: Item, g: Generation): string[] {
  if (item.section !== "wheels-tires" || item.category === "wheels") return [];
  const chosen = [item.front.tire.load_index, item.rear.tire.load_index];
  if (chosen.some((x) => x === null)) return ["Tire load rating is not confirmed. Check it against the sticker in the driver's door."];
  const covered = configurations(g).filter((c) => item.fits.some((t) => matches(t, g, c)));
  const out: string[] = [];
  let unknown = !covered.length;
  let worst: { have: number; need: number } | null = null;
  for (const c of covered) {
    const factory = g.factory_tires.filter((f) => f.trims.includes(c.trim) && c.year >= f.years[0] && c.year <= f.years[1]);
    for (const [i, axle] of (["front", "rear"] as const).entries()) {
      const options = factory.filter((f) => !f.axle || f.axle === axle);
      if (!options.length || options.some((o) => o.load_index === null)) { unknown = true; continue; }
      const need = Math.min(...options.map((o) => o.load_index!)), have = chosen[i]!;
      if (have < need && (!worst || need > worst.need)) worst = { have, need };
    }
  }
  if (worst) out.push(`Load index ${worst.have} is below the factory requirement of ${worst.need}. Do not use this tire on this car.`);
  if (unknown) out.push("The factory load requirement is not confirmed for every version of this car. Check the sticker in the driver's door.");
  return out;
}
