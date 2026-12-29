import { SAFETY_CATEGORIES, type Build, type Generation, type Item, type Platform } from "./schema";
import { configurations, judge, matches, targetsGeneration, isRelevant } from "./fitment";

/** Honesty and safety rules. Returns plain-language problems; empty means OK. */

const STRONG = ["oem", "manufacturer"];

export function checkItem(item: Item, today = new Date().toISOString().slice(0, 10)): string[] {
  const p: string[] = [];
  const supports = item.sources.filter((s) => s.stance === "supports");
  const hasStrong = supports.some((s) => STRONG.includes(s.type));
  const installs = supports.filter((s) => s.type === "owner" && s.installed);
  const owners = new Set(installs.map((s) => s.owner));

  for (const m of new Set(JSON.stringify(item).match(/\bTODO\b[^"]*/g))) p.push(m);
  if (!item.sources.length) p.push("has no source");
  for (const s of item.sources) {
    if (s.checked > today) p.push(`source "${s.title}" has a check date in the future`);
    if (s.type === "owner" && !s.owner) p.push(`owner source "${s.title}" needs an "owner" label`);
    if (!s.url && s.type !== "owner") p.push(`source "${s.title}" needs a URL`);
  }
  if (item.last_reviewed > today) p.push("last_reviewed is in the future");

  switch (item.confidence) {
    case "verified":
      if (!hasStrong) p.push('"verified" needs an OEM or manufacturer source');
      break;
    case "owner-confirmed":
      if (owners.size < 2) p.push(`"owner-confirmed" needs 2 different owners who installed it, found ${owners.size}`);
      break;
    case "reported":
      if (owners.size < 1) p.push('"reported" needs an owner who installed it');
      break;
    case "disputed":
      if (!supports.length || !item.sources.some((s) => s.stance === "disputes"))
        p.push('"disputed" needs at least one source on each side');
      break;
  }
  if (item.confidence !== "disputed" && item.sources.some((s) => s.stance === "disputes"))
    p.push('has a source that disputes it, so confidence must be "disputed"');

  if (SAFETY_CATEGORIES.includes(item.category) && !item.safety_critical)
    p.push(`category "${item.category}" must be marked safety_critical`);
  if (item.safety_critical && !hasStrong && ["verified", "owner-confirmed"].includes(item.confidence))
    p.push('is safety-critical, so without an OEM or manufacturer source it cannot be above "reported"');

  if (!item.universal && !item.fits.length) p.push("lists no compatible cars");
  if (item.universal && item.fits.length) p.push('is universal, so "fits" must be empty');
  if (item.fit_type === "needs-extra-parts" && !item.required_parts?.length)
    p.push("needs extra parts but does not say which");
  if (item.fit_type === "needs-modification" && !item.fit_notes)
    p.push("needs modification but does not say what");

  const urls = new Set(item.sources.map((s) => s.url));
  if (item.section === "mods") {
    if (item.price && item.price.checked > today) p.push("price check date is in the future");
    for (const w of item.power) {
      const src = item.sources.find((s) => s.url === w.source_url);
      if (!src) p.push(`power claim "${w.claim}" does not point to a listed source`);
      else if (w.basis === "independent-test" && src.type === "manufacturer")
        p.push(`power claim "${w.claim}" comes from the manufacturer, so it is not an independent test`);
    }
  }
  if (item.section === "swaps" && item.category === "engine") {
    if (!item.concerns.emissions) p.push("is an engine swap, so it must say something about emissions rules");
    if (!item.safety_critical) p.push("is an engine swap, so it must be marked safety_critical");
  }
  if (item.section === "swaps")
    for (const n of item.oem_part_numbers)
      if (!urls.has(n.source_url)) p.push(`part number ${n.number} does not point to a listed source`);
  return p;
}

export function checkGeneration(g: Generation): string[] {
  const p: string[] = [];
  const engines = new Set(g.engines.map((e) => e.slug));
  const trims = new Set(g.trims.map((t) => t.slug));
  if (engines.size !== g.engines.length) p.push("has duplicate engines");
  if (trims.size !== g.trims.length) p.push("has duplicate trims");
  for (const t of g.trims)
    for (const o of t.offered) {
      if (!engines.has(o.engine)) p.push(`trim "${t.slug}" uses unknown engine "${o.engine}"`);
      if (o.years[0] < g.years[0] || o.years[1] > g.years[1]) p.push(`trim "${t.slug}" has years outside the generation`);
    }
  for (const f of g.factory_tires)
    for (const t of f.trims) if (!trims.has(t)) p.push(`factory tires mention unknown trim "${t}"`);
  return p;
}

export function checkBuild(b: Build, c: Content, today = new Date().toISOString().slice(0, 10)): string[] {
  const p: string[] = [];
  if (b.told_us > today || b.last_reviewed > today) p.push("has a date in the future");
  const g = c.generations.find((x) => x.slug === b.generation);
  if (!g) return [...p, `points to unknown car "${b.generation}"`];
  const cfg = configurations(g).find((x) => x.year === b.year && x.trim === b.trim && x.engine === b.engine);
  if (!cfg) p.push("is a year, trim and engine that were never sold together");
  for (const part of b.parts) {
    if (!part.item) continue;
    const item = c.items.find((i) => i.slug === part.item);
    if (!item) p.push(`links to unknown item "${part.item}"`);
    // One of the two is wrong, and a person has to find out which.
    else if (cfg && judge(item, g, cfg) === "does-not-fit") p.push(`has "${part.item}" installed, but we say it does not fit this car`);
  }
  return p;
}

export type Content = { platforms: Platform[]; generations: Generation[]; items: Item[]; builds: Build[] };
export type Problem = { where: string; message: string };

/** Everything, including links between files. */
export function checkContent(c: Content, today?: string): Problem[] {
  const out: Problem[] = [];
  const add = (where: string, ms: string[]) => ms.forEach((message) => out.push({ where, message }));
  const platforms = new Set(c.platforms.map((x) => x.slug));
  const items = new Set(c.items.map((x) => x.slug));

  for (const [kind, list] of Object.entries(c)) {
    const seen = new Set<string>();
    for (const x of list as { slug: string }[]) {
      if (seen.has(x.slug)) add(x.slug, [`is used twice in ${kind}`]);
      seen.add(x.slug);
    }
  }
  // The same part entered twice, which is easy to do once there are many files.
  const parts = new Map<string, string>();
  for (const i of c.items) {
    if (i.section !== "mods") continue;
    for (const key of [i.product_url, i.part_number && `${i.brand} ${i.part_number}`]) {
      if (!key) continue;
      const other = parts.get(key.toLowerCase());
      if (other && other !== i.slug) add(i.slug, [`is the same part as "${other}" (${key})`]);
      parts.set(key.toLowerCase(), i.slug);
    }
  }
  for (const g of c.generations) {
    add(g.slug, checkGeneration(g));
    if (!platforms.has(g.platform)) add(g.slug, [`points to unknown platform "${g.platform}"`]);
  }
  for (const b of c.builds) add(b.slug, checkBuild(b, c, today));
  for (const item of c.items) {
    add(item.slug, checkItem(item, today));
    for (const t of [...item.fits, ...item.does_not_fit, ...item.unconfirmed]) {
      const gens = c.generations.filter((g) => targetsGeneration(t, g));
      if (!gens.length) add(item.slug, [`targets unknown car "${t.generation ?? t.platform}"`]);
      // Catches typos, and years or trims that never existed.
      else if (!gens.some((g) => configurations(g).some((cfg) => matches(t, g, cfg))))
        add(item.slug, [`has a target that matches no real year/trim/engine: ${JSON.stringify(t)}`]);
      for (const [key, known] of [["trims", (g: Generation) => g.trims], ["engines", (g: Generation) => g.engines]] as const)
        for (const s of t[key] ?? [])
          if (gens.length && !gens.some((g) => known(g).some((k) => k.slug === s))) add(item.slug, [`mentions unknown ${key.slice(0, -1)} "${s}"`]);
    }
    if (!item.universal && c.generations.length && !c.generations.some((g) => isRelevant(item, g)))
      add(item.slug, ["does not end up fitting any car"]);
    for (const part of [...(item.required_parts ?? []), ...(item.recommended_parts ?? []), ...(item.conflicts ?? [])])
      if (part.item && !items.has(part.item)) add(item.slug, [`links to unknown item "${part.item}"`]);
  }
  return out;
}
