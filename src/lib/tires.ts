import type { Generation, Item } from "./schema";
import { configurations, matches } from "./fitment";

/** Load-rating warnings for wheel and tire setups. Unknown always warns. */
export function tireLoadWarnings(item: Item, g: Generation): string[] {
  if (item.section !== "wheels-tires" || item.category === "wheels") return [];
  const chosen = [item.front.tire.load_index, item.rear.tire.load_index];
  if (chosen.some((x) => x === null)) return ["Tire load rating is not confirmed. Check it against the sticker in the driver's door."];
  const lowest = Math.min(...(chosen as number[]));
  const covered = configurations(g).filter((c) => item.fits.some((t) => matches(t, g, c)));
  const needed = covered.map((c) => {
    const options = g.factory_tires.filter((f) => f.trims.includes(c.trim) && c.year >= f.years[0] && c.year <= f.years[1]);
    return options.length && options.every((o) => o.load_index !== null) ? Math.min(...options.map((o) => o.load_index!)) : null;
  });
  const known = needed.filter((n): n is number => n !== null);
  const out: string[] = [];
  if (known.some((n) => lowest < n)) out.push(`Load index ${lowest} is below the factory requirement of ${Math.max(...known)}. Do not use this tire on this car.`);
  if (known.length < needed.length || !needed.length) out.push("The factory load requirement is not confirmed for every version of this car. Check the sticker in the driver's door.");
  return out;
}
