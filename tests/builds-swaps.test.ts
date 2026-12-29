import { describe, expect, it } from "vitest";
import { checkFit, isRelevant } from "../src/lib/fitment";
import { loadContent } from "../src/lib/load";
import { checkBuild, checkItem } from "../src/lib/rules";
import { BuildSchema, type Build, type Item } from "../src/lib/schema";

const { content } = loadContent();
const car = (s: string) => content.generations.find((g) => g.slug === s)!;
const item = (s: string) => content.items.find((i) => i.slug === s)!;
const miata = car("mazda-mx-5-miata-nb");

describe("swaps", () => {
  it("keeps Sport rotors to cars that need them", () => {
    const rotors = item("miata-sport-rear-rotors-nb");
    expect(checkFit(rotors, miata, { year: 1999, trim: "base" }).status).toBe("fits");
    expect(checkFit(rotors, miata, { year: 2001, trim: "ls" }).status).toBe("not-confirmed");
    expect(checkFit(rotors, miata, { year: 2004, trim: "base" }).status).toBe("does-not-fit");
  });
  it("does not promise a Miata engine kit for the Mazdaspeed", () =>
    expect(checkFit(item("honda-k24z3-swap-nb-miata"), miata, { trim: "mazdaspeed" }).status).toBe("not-confirmed"));
  it("keeps the first-generation engine kit off the newer cars", () => {
    const swap = item("honda-k24a2-swap-fr-s-86-brz");
    for (const s of ["scion-fr-s-zn6", "toyota-86-zn6", "subaru-brz-zc6"]) {
      expect(isRelevant(swap, car(s))).toBe(true);
      expect(checkFit(swap, car(s)).notes.join()).toContain("Manual transmission cars only");
    }
    expect(isRelevant(swap, car("toyota-gr86-zn8"))).toBe(false);
  });
  it("makes engine swaps mention emissions and carry a warning", () => {
    const s = structuredClone(item("honda-k24z3-swap-nb-miata")) as Item;
    expect(checkItem(s)).toEqual([]);
    const bad = { ...s, safety_critical: false, concerns: { ...s.concerns, emissions: null } } as Item;
    expect(checkItem(bad)).toHaveLength(2);
  });
});

describe("builds", () => {
  const b = content.builds[0];
  const check = (over: Partial<Build>) => checkBuild({ ...b, ...over }, content).join();
  it("passes with real content", () => expect(check({})).toBe(""));
  it("needs the owner's permission", () => expect(BuildSchema.safeParse({ ...b, permission: false }).success).toBe(false));
  it("rejects a car that was never sold", () => expect(check({ year: 2010 })).toContain("never sold"));
  it("rejects an unknown car or part", () => {
    expect(check({ generation: "nope" })).toContain("unknown car");
    expect(check({ parts: [{ name: "x", category: "brakes", item: "nope", details: [] }] })).toContain("unknown item");
  });
  it("flags a build that contradicts our fitment", () =>
    expect(checkBuild({ ...b, generation: miata.slug, year: 2004, trim: "base", engine: "1-8", parts: [{ name: "x", category: "brakes", item: "miata-sport-rear-rotors-nb", details: [] }] }, content).join()).toContain("does not fit this car"));
});
