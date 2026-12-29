/** Merges the cached NHTSA list with the cars we cover. Pure, so it is easy to test. */
export type Covered = { slug: string; make: string; model: string; vpic: string[]; years: [number, number] };
export type Choice = { label: string; car: string | null };

export function modelChoices(make: string, year: number, listed: string[], covered: Covered[]): Choice[] {
  const ours = covered.filter((c) => c.make === make && year >= c.years[0] && year <= c.years[1]);
  const replaced = new Set(ours.flatMap((c) => c.vpic));
  return [
    ...ours.map((c) => ({ label: c.model, car: c.slug })),
    ...listed.filter((m) => !replaced.has(m)).map((m) => ({ label: m, car: null })),
  ].sort((a, b) => a.label.localeCompare(b.label, "en", { numeric: true }));
}

/** Other years of the same model that we do cover. */
export function otherYears(make: string, model: string, covered: Covered[]): Covered[] {
  return covered.filter((c) => c.make === make && (c.model === model || c.vpic.includes(model)));
}
