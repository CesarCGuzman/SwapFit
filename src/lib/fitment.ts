import type { Generation, Item, Target } from "./schema";

/**
 * Fitment works on "configurations": every real year + trim + engine combination
 * of a generation. Each one is judged on its own, then summed up for whatever the
 * visitor has selected so far. Anything not covered by a source is "not-confirmed".
 */
export type Config = { year: number; trim: string; engine: string };
export type Selection = { year?: number; trim?: string; engine?: string };
export type Verdict = "fits" | "does-not-fit" | "not-confirmed";
export type FitResult = { status: Verdict | "some"; notes: string[] };

export function configurations(g: Generation): Config[] {
  const seen = new Map<string, Config>();
  for (const t of g.trims)
    for (const o of t.offered)
      for (let year = o.years[0]; year <= o.years[1]; year++)
        seen.set(`${year}|${t.slug}|${o.engine}`, { year, trim: t.slug, engine: o.engine });
  return [...seen.values()];
}

export function targetsGeneration(t: Target, g: Generation): boolean {
  return t.generation ? t.generation === g.slug : t.platform === g.platform;
}

export function matches(t: Target, g: Generation, c: Config): boolean {
  return (
    targetsGeneration(t, g) &&
    (!t.years || (c.year >= t.years[0] && c.year <= t.years[1])) &&
    (!t.trims || t.trims.includes(c.trim)) &&
    (!t.engines || t.engines.includes(c.engine))
  );
}

type FitFields = Pick<Item, "universal" | "fits" | "does_not_fit" | "unconfirmed">;

export function judge(item: FitFields, g: Generation, c: Config): Verdict {
  // The most cautious statement wins.
  if (item.does_not_fit.some((t) => matches(t, g, c))) return "does-not-fit";
  if (item.unconfirmed.some((t) => matches(t, g, c))) return "not-confirmed";
  if (item.universal || item.fits.some((t) => matches(t, g, c))) return "fits";
  return "not-confirmed";
}

export function checkFit(item: FitFields, g: Generation, sel: Selection = {}): FitResult {
  const configs = configurations(g).filter(
    (c) =>
      (sel.year === undefined || c.year === sel.year) &&
      (sel.trim === undefined || c.trim === sel.trim) &&
      (sel.engine === undefined || c.engine === sel.engine),
  );
  if (!configs.length) return { status: "not-confirmed", notes: [] };
  const verdicts = new Set(configs.map((c) => judge(item, g, c)));
  const notes = [...item.does_not_fit, ...item.unconfirmed, ...item.fits]
    .filter((t) => t.note && configs.some((c) => matches(t, g, c)))
    .map((t) => t.note!);
  const status = verdicts.size === 1 ? [...verdicts][0] : verdicts.has("fits") ? "some" : "not-confirmed";
  return { status, notes: [...new Set(notes)] };
}

/** Is this item worth listing on the car's page at all? */
export function isRelevant(item: FitFields, g: Generation): boolean {
  return item.universal || configurations(g).some((c) => judge(item, g, c) === "fits");
}

/** Cars this item fits, in the order the listing names them, so the main car comes first. */
export function carsFor(item: FitFields, cars: Generation[]): Generation[] {
  const at = (g: Generation) => item.fits.findIndex((t) => targetsGeneration(t, g));
  return cars.filter((g) => isRelevant(item, g)).sort((a, b) => at(a) - at(b));
}

export type FitRow = { trim: string; engine: string; spans: { verdict: Verdict; years: [number, number] }[] };

/** One row per trim and engine we have something to say about, with years joined. */
export function fitTable(item: FitFields, g: Generation): FitRow[] {
  const rows = new Map<string, FitRow>();
  const stated = new Set<string>();
  for (const c of configurations(g).sort((a, b) => a.year - b.year)) {
    const key = `${c.trim}|${c.engine}`;
    const row = rows.get(key) ?? { trim: c.trim, engine: c.engine, spans: [] };
    rows.set(key, row);
    const verdict = judge(item, g, c);
    if (verdict !== "not-confirmed" || item.unconfirmed.some((t) => matches(t, g, c))) stated.add(key);
    const last = row.spans.at(-1);
    if (last && last.verdict === verdict && last.years[1] === c.year - 1) last.years[1] = c.year;
    else row.spans.push({ verdict, years: [c.year, c.year] });
  }
  return [...rows].filter(([key]) => stated.has(key)).map(([, row]) => row);
}
