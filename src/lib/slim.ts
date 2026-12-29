import type { Generation, Item, Target } from "./schema";

/**
 * Item and car data without the long text a list never shows. Pages that ship
 * every part to the browser use these, so they stay quick on a phone.
 */
type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
const omit = (o: object, keys: readonly string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

const DETAIL = ["sources", "confidence_reason", "last_reviewed", "tools", "known_problems", "concerns", "power", "product_url", "difficulty", "fit_notes",
  "recommended_parts", "front", "rear", "suspension_height", "rubbing", "spacers", "brake_clearance", "oem_part_numbers", "programming"] as const;
const PLANNER = ["conflicts"] as const;

/** For the build planner, which also needs conflicts and fitment notes. */
export type PlanItem = Without<Item, (typeof DETAIL)[number]>;
/** For lists of parts. */
export type ListItem = Without<PlanItem, (typeof PLANNER)[number]>;

export const forPlanner = (i: Item) => omit(i, DETAIL) as PlanItem;
const bare = (list: Target[]): Target[] => list.map((t) => ({ ...t, note: undefined }));
export const forList = (i: Item) =>
  ({ ...omit(i, [...DETAIL, ...PLANNER]), fits: bare(i.fits), does_not_fit: bare(i.does_not_fit), unconfirmed: bare(i.unconfirmed) }) as ListItem;
/** A car with only what the pickers and fitment checks use. */
export const forPicker = (g: Generation): Generation => ({ ...g, summary: "", gaps: [], factory_tires: [], photo: null, sources: [] });
