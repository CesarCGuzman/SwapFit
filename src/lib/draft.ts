import type { PageFacts } from "./page-facts";
import { CATEGORIES, SAFETY_CATEGORIES, type Item } from "./schema";

export type DraftOptions = { url: string; category: string; source: "oem" | "manufacturer" | "retailer"; today: string };
export const TODO = "TODO";
export const slugify = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70).replace(/-$/, "");

/** A listing with only what the page stated. Everything a person must supply says TODO, and the rules refuse TODO. */
export function makeDraft(facts: PageFacts, o: DraftOptions): Item {
  const mods = (CATEGORIES.mods as readonly string[]).includes(o.category);
  if (!mods && !(CATEGORIES["wheels-tires"] as readonly string[]).includes(o.category))
    throw new Error(`Unknown category "${o.category}". Use one of: ${[...CATEGORIES.mods, ...CATEGORIES["wheels-tires"]].join(", ")}`);
  const title = facts.title ?? `${TODO}: title`;
  const maker = o.source !== "retailer";
  const corner = () => ({
    wheel: { diameter_in: null, width_in: null, offset_mm: null, bolt_pattern: null, center_bore_mm: null },
    tire: { size: null, load_index: null, speed_rating: null },
  });
  const eo = facts.carbOrders.join(", ");
  return {
    title,
    slug: slugify(facts.title ?? `draft-${facts.partNumber ?? "part"}`),
    section: mods ? "mods" : "wheels-tires",
    category: o.category,
    summary: `${TODO}: what it is, in our own words`,
    fit_type: facts.modification.length ? "needs-modification" : "direct",
    fit_notes: facts.modification.length ? `${TODO}: say what has to be modified` : `${TODO}: does it bolt on with nothing extra? Say so, or use null`,
    sample: false,
    universal: false,
    fits: facts.fits.map((f) => ({
      generation: f.generation,
      years: f.years,
      ...(f.trims.length && { trims: f.trims }),
      ...(f.engines.length && { engines: f.engines }),
      // Without a trim or engine this covers every version of the car, so make someone check that.
      ...(!f.trims.length && !f.engines.length && { note: `${TODO}: the page names no trim or engine. Check it really covers all of them, then delete this note` }),
    })),
    does_not_fit: [],
    unconfirmed: [],
    required_parts: null,
    recommended_parts: null,
    conflicts: null,
    difficulty: null,
    tools: null,
    known_problems: null,
    concerns: {
      warranty: null,
      emissions: facts.carbBlocked ? "The seller says it is not approved for California (CARB)." : eo ? `${TODO}: the page gives CARB number ${eo}. Say which years it covers` : null,
      street_legal: null,
    },
    safety_critical: SAFETY_CATEGORIES.includes(o.category),
    sources: [{ url: o.url, type: o.source, title: `${TODO}: page name`, checked: o.today, summary: `${TODO}: what this page says, in our own words`, stance: "supports" }],
    confidence: maker ? "verified" : "unverified",
    confidence_reason: `${TODO}: why this rating`,
    last_reviewed: o.today,
    ...(mods
      ? {
          brand: facts.brand ?? `${TODO}: brand`,
          part_number: facts.partNumber,
          price: facts.price ? { usd: facts.price, checked: o.today, seller: `${TODO}: seller` } : null,
          product_url: o.url,
          power: [],
        }
      : { front: corner(), rear: corner(), suspension_height: null, rubbing: null, spacers: null, brake_clearance: null }),
  } as Item;
}
