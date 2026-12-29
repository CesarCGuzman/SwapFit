import { describe, expect, it } from "vitest";
import { loadContent } from "../src/lib/load";
import { buildText, parseBuilds, reviewBuild, withPart, type PartStatus } from "../src/lib/my-build";

const { content } = loadContent();
const car = (s: string) => content.generations.find((g) => g.slug === s)!;
const miata = car("mazda-mx-5-miata-nb"), gr86 = car("toyota-gr86-zn8"), brz = car("subaru-brz-zc6"), explorer = car("ford-explorer-u625");
const review = (g: typeof miata, parts: string[], sel = {}, status: PartStatus = "plan") => reviewBuild(Object.fromEntries(parts.map((p) => [p, status])), content.items, g, sel);
const alerts = (r: ReturnType<typeof review>, part: string) => r.parts.find((p) => p.item.slug === part)!.alerts;
const KIT = "eibach-anti-roll-kit-gr86-brz", BAR = "eibach-front-anti-roll-bar-86-brz";

describe("my build", () => {
  it("reports a clash on both parts, though only one page mentions it", () => {
    const r = review(gr86, [KIT, BAR]);
    for (const p of [KIT, BAR]) expect(alerts(r, p).some((a) => a.level === "stop" && a.text.startsWith("Conflicts with"))).toBe(true);
    expect(alerts(review(gr86, [KIT]), KIT).some((a) => a.level === "stop")).toBe(false);
  });
  it("stops a part that does not fit, and questions one nobody confirmed", () => {
    const rotors = "miata-sport-rear-rotors-nb";
    expect(alerts(review(miata, [rotors], { year: 2004, trim: "base" }), rotors)[0].level).toBe("stop");
    expect(alerts(review(miata, [rotors], { year: 2001, trim: "ls" }), rotors)[0].level).toBe("check");
  });
  it("allows one engine, and questions parts made for the old one", () => {
    const a = "honda-k24z3-swap-nb-miata", b = "honda-k24a2-swap-nb-miata", cooler = "mishimoto-oil-cooler-nb-miata", bars = "eibach-anti-roll-kit-nb-miata";
    const r = review(miata, [a, b, cooler, bars], { year: 2000, trim: "base" });
    expect(alerts(r, a).some((x) => x.text.startsWith("A car takes one engine"))).toBe(true);
    expect(alerts(r, cooler).some((x) => x.text.includes("original engine"))).toBe(true);
    expect(alerts(r, bars).some((x) => x.text.includes("original engine"))).toBe(false);
  });
  it("never shows a bare claim as settled", () => {
    const w = "velgen-classic5-v2-22x10-5-explorer-st";
    expect(alerts(review(explorer, [w], { year: 2022, trim: "st" }), w).some((a) => a.text.includes("only a claim"))).toBe(true);
  });
  it("lists each extra part once and says what it is for", () => {
    const r = review(miata, ["honda-k24z3-swap-nb-miata", "honda-k24a2-swap-nb-miata"]);
    expect(r.needs.filter((n) => n.name === "Clutch kit for a 1.8L Miata")).toHaveLength(1);
    expect(r.needs.find((n) => n.name === "Clutch kit for a 1.8L Miata")!.for).toHaveLength(2);
  });
  it("skips the extras of a part that does not fit", () =>
    expect(review(miata, ["miata-sport-rear-rotors-nb"], { year: 2004, trim: "base" }).needs).toEqual([]));
  it("adds up only listed prices still to buy, and counts the rest", () => {
    const parts = ["mishimoto-intake-fr-s-brz", "mishimoto-oil-cooler-fr-s-86-brz", "honda-k24a2-swap-fr-s-86-brz"];
    const c = review(brz, parts).cost;
    expect(c.toBuy).toBeCloseTo(381.95 + 696.95);
    expect(c.noPrice).toBe(1);
    expect(review(brz, parts, {}, "have").cost).toEqual({ toBuy: 0, noPrice: 0 });
  });
  it("notices saved parts that left the site", () => expect(review(brz, ["gone"]).missing).toEqual(["gone"]));
  it("keeps warnings in the copied text", () => {
    const t = buildText("GR86", review(gr86, [KIT, BAR]));
    expect(t).toContain("Problem: Conflicts with");
    expect(t).toContain("Safety-critical");
  });
  it("saves parts per car and survives damaged data", () => {
    const b = withPart(withPart(null, "a", "x", "plan"), "b", "x", "have");
    expect(withPart(b, "a", "x", null)).toEqual({ a: {}, b: { x: "have" } });
    expect(parseBuilds([1])).toBeNull();
    expect(parseBuilds({ a: { x: "plan", y: 3 }, b: "no" })).toEqual({ a: { x: "plan" } });
  });
});
