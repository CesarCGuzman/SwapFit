import type { FitResult } from "./fitment";
import type { Confidence, Generation, Item } from "./schema";

export const FIT_LABEL: Record<FitResult["status"], string> = {
  fits: "Fits",
  some: "Fits some versions",
  "does-not-fit": "Does not fit",
  "not-confirmed": "Not confirmed",
};
export const CONFIDENCE_LABEL: Record<Confidence, { name: string; meaning: string }> = {
  verified: { name: "Verified", meaning: "Backed by the car maker or the part's manufacturer." },
  "owner-confirmed": { name: "Owner-confirmed", meaning: "At least two different owners say they installed it." },
  reported: { name: "Reported", meaning: "One owner says they installed it." },
  disputed: { name: "Disputed", meaning: "Sources disagree." },
  unverified: { name: "Unverified", meaning: "Someone claims it fits, but we found no proof of an install." },
};
/** Nothing better than a claim, or sources that disagree. Never shown as a plain "Fits". */
export const isWeak = (c: Confidence) => c === "unverified" || c === "disputed";
export const fitLabel = (status: FitResult["status"], c: Confidence) =>
  !isWeak(c) ? FIT_LABEL[status] : status === "fits" ? "Claimed to fit" : status === "some" ? "Claimed to fit some versions" : FIT_LABEL[status];
export const FIT_TYPE_LABEL: Record<Item["fit_type"], string> = {
  direct: "Bolts on",
  "needs-extra-parts": "Needs extra parts",
  "needs-modification": "Needs modification",
};
export const SECTION_LABEL: Record<Item["section"], string> = { mods: "Mods", "wheels-tires": "Wheels & tires", swaps: "Swaps" };
export const SOURCE_LABEL = { oem: "Car maker", manufacturer: "Part manufacturer", retailer: "Retailer", owner: "Owner report", reference: "Reference site" };

const WORDS: Record<string, string> = {
  "intake-intercooler": "Intake & intercooler", "safety-restraints": "Airbags & seat belts", "wheel-tire-setup": "Wheel & tire setup",
};
export const categoryLabel = (c: string) => WORDS[c] ?? c[0].toUpperCase() + c.slice(1).replaceAll("-", " ");
export const yearRange = ([a, b]: readonly [number, number] | number[]) => (a === b ? `${a}` : `${a}–${b}`);
export const carName = (g: Generation) => `${yearRange(g.years)} ${g.make} ${g.model}`;
export const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
export const longDate = (d: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
