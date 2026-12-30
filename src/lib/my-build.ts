import { checkFit, type FitResult, type Selection } from "./fitment";
import { isWeak, usd } from "./labels";
import type { Generation } from "./schema";
import type { PlanItem } from "./slim";

/** "plan" is still to buy. "have" is bought or already on the car. */
export type PartStatus = "plan" | "have";
/** Saved parts for each car, by car slug and then part slug. */
export type SavedBuilds = Record<string, Record<string, PartStatus>>;

export function parseBuilds(v: unknown): SavedBuilds | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const out: SavedBuilds = {};
  for (const [car, parts] of Object.entries(v)) {
    if (!parts || typeof parts !== "object") continue;
    const ok = Object.entries(parts).filter((e): e is [string, PartStatus] => e[1] === "plan" || e[1] === "have");
    if (ok.length) out[car] = Object.fromEntries(ok);
  }
  return out;
}
/** Sets one part, or removes it when `status` is null. */
export function withPart(b: SavedBuilds | null, car: string, part: string, status: PartStatus | null): SavedBuilds {
  const { [part]: _, ...rest } = b?.[car] ?? {};
  return { ...b, [car]: status ? { ...rest, [part]: status } : rest };
}

export type Alert = { level: "stop" | "check"; text: string };
export type BuildPart = { item: PlanItem; status: PartStatus; fit: FitResult; alerts: Alert[] };
export type Review = {
  parts: BuildPart[];
  /** Things other parts call for that are not in the build. */
  needs: { name: string; why: string; item?: string; for: string[] }[];
  cost: { toBuy: number; noPrice: number };
  /** Saved parts we no longer list. */
  missing: string[];
};

const ENGINE_BOUND = ["intake-intercooler", "exhaust", "tuning", "cooling"];
const isEngineSwap = (i: PlanItem) => i.section === "swaps" && i.category === "engine";

export function reviewBuild(saved: Record<string, PartStatus>, items: PlanItem[], g: Generation, sel: Selection): Review {
  const chosen = items.filter((i) => Object.hasOwn(saved, i.slug));
  const swaps = chosen.filter(isEngineSwap);
  const names = (list: PlanItem[]) => list.map((i) => i.title).join(" and ");

  const parts = chosen.map((item): BuildPart => {
    const fit = checkFit(item, g, sel);
    const alerts: Alert[] = [];
    if (fit.status === "does-not-fit") alerts.push({ level: "stop", text: "Our sources say this does not fit your car." });
    if (fit.status === "not-confirmed") alerts.push({ level: "check", text: "We have no source that says this fits your car. Ask the maker first." });
    if (fit.status === "some") alerts.push({ level: "check", text: "This fits only some versions. Choose your year, trim and engine above." });
    if (["fits", "some"].includes(fit.status) && isWeak(item.confidence)) alerts.push({ level: "check", text: "The fit is only a claim, with no proof behind it." });
    alerts.push(...fit.notes.map((text): Alert => ({ level: "check", text })));
    // A conflict counts whichever of the two pages mentions it.
    for (const other of chosen) {
      if (other === item) continue;
      const own = item.conflicts?.find((c) => c.item === other.slug), theirs = other.conflicts?.find((c) => c.item === item.slug);
      if (own || theirs) alerts.push({ level: "stop", text: `Conflicts with ${other.title}. ${(own ?? theirs)!.why}` });
    }
    for (const c of item.conflicts ?? []) if (!c.item) alerts.push({ level: "check", text: `Do not combine with: ${c.name}. ${c.why}` });
    const rivals = swaps.filter((s) => s !== item);
    if (isEngineSwap(item) && rivals.length) alerts.push({ level: "stop", text: `A car takes one engine. You also have ${names(rivals)}.` });
    if (!isEngineSwap(item) && swaps.length && ENGINE_BOUND.includes(item.category))
      alerts.push({ level: "check", text: `We checked this fit with the original engine, not with the ${names(swaps)}.` });
    return { item, status: saved[item.slug], fit, alerts };
  });

  const needs = new Map<string, Review["needs"][number]>();
  // No point listing extras for a part that does not fit in the first place.
  for (const { item: i } of parts.filter((p) => p.fit.status !== "does-not-fit"))
    for (const p of i.required_parts ?? []) {
      if (p.item && Object.hasOwn(saved, p.item)) continue;
      const seen = needs.get(p.item ?? p.name);
      if (seen) seen.for.push(i.title);
      else needs.set(p.item ?? p.name, { ...p, for: [i.title] });
    }

  const toBuy = parts.filter((p) => p.status === "plan").map((p) => (p.item.section === "mods" ? p.item.price?.usd ?? null : null));
  return {
    parts,
    needs: [...needs.values()],
    cost: { toBuy: toBuy.reduce<number>((a, n) => a + (n ?? 0), 0), noPrice: toBuy.filter((n) => n === null).length },
    missing: Object.keys(saved).filter((s) => !items.some((i) => i.slug === s)),
  };
}

/** Plain text to paste into a message or take to a shop. Warnings go along with the parts. */
export function buildText(car: string, r: Review): string {
  const list = (title: string, status: PartStatus) => {
    const parts = r.parts.filter((p) => p.status === status);
    return parts.length ? [`\n${title}`, ...parts.flatMap((p) => [
      `- ${p.item.title}${p.item.section === "mods" && p.item.part_number ? ` (${p.item.part_number})` : ""}`,
      ...(p.item.safety_critical ? ["  Safety-critical: have a qualified shop check it."] : []),
      ...p.alerts.map((a) => `  ${a.level === "stop" ? "Problem" : "Check"}: ${a.text}`),
    ])] : [];
  };
  return [
    `My build: ${car}`,
    ...list("To buy", "plan"),
    ...list("Already have", "have"),
    ...(r.needs.length ? ["\nAlso needed", ...r.needs.map((n) => `- ${n.name} (for ${n.for.join(", ")})`)] : []),
    ...(r.cost.toBuy ? [`\nListed prices still to buy: about ${usd(r.cost.toBuy)}${r.cost.noPrice ? `, plus ${r.cost.noPrice} with no price` : ""}`] : []),
  ].join("\n");
}
