import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { carsFor, checkFit, fitTable, isRelevant } from "../src/lib/fitment";
import { fitLabel } from "../src/lib/labels";
import { loadContent } from "../src/lib/load";
import { forList, forPicker } from "../src/lib/slim";
import { modelChoices, otherYears } from "../src/lib/picker";
import { checkContent, checkItem } from "../src/lib/rules";
import { ItemSchema, type Item, type Source } from "../src/lib/schema";
import { browse } from "../src/lib/browse";
import { compareTires, compareWheels, diameterIn, loadLb, parseTire } from "../src/lib/tire-math";
import { tireLoadWarnings } from "../src/lib/tires";

const { content, problems } = loadContent();
const car = (s: string) => content.generations.find((g) => g.slug === s)!;
const item = (s: string) => content.items.find((i) => i.slug === s)!;
const explorer = car("ford-explorer-u625"), aviator = car("lincoln-aviator-u611"), police = car("ford-police-interceptor-utility-2020"), miata = car("mazda-mx-5-miata-nb");
const intake = item("afe-momentum-gt-intake-3-0-ecoboost"), cooler = item("mishimoto-oil-cooler-nb-miata"), adapter = item("fab9-mazdaspeed-intercooler-adapter");

const src = (over: Partial<Source> = {}): Source => ({ url: "https://example.com/a", type: "owner", title: "Post", checked: "2026-01-01", summary: "x", owner: "a", installed: true, stance: "supports", ...over });
const make = (over: Partial<Item>) => ({ ...structuredClone(intake), power: [], ...over }) as Item;

describe("real content", () => {
  it("passes every rule", () => expect(problems).toEqual([]));
  it("holds no sample data", () => expect(content.items.some((i) => i.sample)).toBe(false));
});

it("notices the same part entered twice", () => {
  const twin = make({ slug: "twin" });
  const said = checkContent({ ...content, items: [...content.items, twin] }).filter((p) => p.where === "twin").map((p) => p.message);
  expect(said.some((m) => m.includes(`same part as "${intake.slug}"`))).toBe(true);
});

describe("fitment", () => {
  it("shares one part across brands on a platform", () => {
    expect(checkFit(intake, explorer, { year: 2022, trim: "st" }).status).toBe("fits");
    expect(checkFit(intake, aviator, { year: 2022, trim: "reserve" }).status).toBe("fits");
  });
  it("does not assume a sibling fits just because it shares the engine", () => {
    expect(checkFit(intake, police, { engine: "3-0-ecoboost" }).status).toBe("not-confirmed");
    expect(isRelevant(intake, police)).toBe(false);
  });
  it("does not stretch past the sourced years, engine or trim", () => {
    expect(checkFit(intake, explorer, { year: 2024, trim: "st" }).status).toBe("fits");
    expect(checkFit(intake, explorer, { year: 2024, trim: "king-ranch" }).status).toBe("not-confirmed");
    expect(checkFit(intake, aviator, { year: 2024, trim: "reserve" }).status).toBe("not-confirmed");
    expect(checkFit(intake, explorer, { year: 2022, trim: "xlt" }).status).toBe("not-confirmed");
    expect(checkFit(intake, aviator, { trim: "grand-touring" }).status).toBe("not-confirmed");
  });
  it("says 'some' until the car is specific enough", () => expect(checkFit(intake, explorer).status).toBe("some"));
  it("separates the Mazdaspeed from other NB Miatas", () => {
    expect(checkFit(cooler, miata, { year: 2004, trim: "ls" }).status).toBe("fits");
    const ms = checkFit(cooler, miata, { year: 2004, trim: "mazdaspeed" });
    expect(ms.status).toBe("not-confirmed");
    expect(ms.notes).toHaveLength(1);
    expect(checkFit(adapter, miata, { trim: "mazdaspeed" }).status).toBe("fits");
    expect(checkFit(adapter, miata, { trim: "base" }).status).toBe("does-not-fit");
  });
  it("never leaks between unrelated cars", () => {
    expect(isRelevant(intake, miata)).toBe(false);
    expect(isRelevant(cooler, explorer)).toBe(false);
  });
  it("treats a combination that was never sold as not confirmed", () =>
    expect(checkFit(adapter, miata, { year: 1999, trim: "mazdaspeed" }).status).toBe("not-confirmed"));
  it("leaves versions no source mentions out of the table", () =>
    expect(fitTable(intake, explorer).some((r) => r.trim === "xlt")).toBe(false));
  it("joins years in the table", () =>
    {
    const spans = (trim: string) => fitTable(intake, explorer).find((r) => r.trim === trim)!.spans;
    expect(spans("st")).toEqual([{ verdict: "fits", years: [2020, 2026] }]);
    expect(spans("king-ranch")).toEqual([{ verdict: "fits", years: [2021, 2023] }, { verdict: "not-confirmed", years: [2024, 2024] }]);
  });
  it("keeps two generations of one model apart, unless a source names both", () => {
    const [first, second] = [car("subaru-brz-zc6"), car("subaru-brz-zd8")];
    for (const s of ["mishimoto-oil-cooler-fr-s-86-brz", "mishimoto-intake-fr-s-brz"]) expect([isRelevant(item(s), first), isRelevant(item(s), second)]).toEqual([true, false]);
    for (const s of ["mishimoto-oil-cooler-gr86-brz", "eibach-pro-kit-gr86-brz"]) expect([isRelevant(item(s), first), isRelevant(item(s), second)]).toEqual([false, true]);
    const bar = item("eibach-front-anti-roll-bar-86-brz");
    expect([isRelevant(bar, first), isRelevant(bar, second)]).toEqual([true, true]);
    expect(checkFit(bar, first, { trim: "ts" }).status).toBe("not-confirmed");
  });
  it("puts the car a part was made for first", () => {
    const wheel = item("kogeki-17x8-nd-miata");
    expect(carsFor(wheel, content.generations).map((g) => g.code)).toEqual(["ND", "NA", "NB", null]);
  });
});

describe("rules", () => {
  const says = (i: Item, words: string) => expect(checkItem(i).join("\n")).toContain(words);
  it("needs a source", () => says(make({ sources: [] }), "no source"));
  it("needs a maker source for verified", () => says(make({ sources: [src()] }), "OEM or manufacturer"));
  it("needs two different owners for owner-confirmed", () => {
    says(make({ confidence: "owner-confirmed", sources: [src(), src({ url: "https://example.com/b" })] }), "found 1");
    expect(checkItem(make({ confidence: "owner-confirmed", sources: [src(), src({ owner: "b" })] }))).toEqual([]);
  });
  it("does not count owners who never installed it", () => says(make({ confidence: "reported", sources: [src({ installed: false })] }), "needs an owner"));
  it("caps safety-critical parts at reported without a maker source", () => {
    const brakes = { category: "brakes", safety_critical: true } as Partial<Item>;
    says(make({ ...brakes, confidence: "owner-confirmed", sources: [src(), src({ owner: "b" })] }), "above");
    expect(checkItem(make({ ...brakes, confidence: "reported", sources: [src()] }))).toEqual([]);
  });
  it.each(["brakes", "suspension", "drivetrain", "safety-restraints"])("forces the safety flag on %s", (category) =>
    says(make({ category } as Partial<Item>), "safety_critical"));
  it("makes conflicting sources disputed", () => says(make({ sources: [...intake.sources, src({ stance: "disputes" })] }), "disputed"));
  it("rejects maker claims dressed up as independent tests", () =>
    says(make({ power: [{ claim: "+15 hp", basis: "independent-test", source_url: intake.sources[0].url! }] } as Partial<Item>), "not an independent test"));
  it("rejects dates in the future", () => says(make({ last_reviewed: "2999-01-01" }), "future"));
  it("requires details when extra parts or modification are needed", () => {
    says(make({ fit_type: "needs-extra-parts", required_parts: null }), "which");
    says(make({ fit_type: "needs-modification", fit_notes: null }), "what");
  });
  it("rejects unknown cars, trims and years", () => {
    const run = (fits: Item["fits"]) => checkContent({ ...content, items: [make({ slug: "x", fits, unconfirmed: [] })] }).map((p) => p.message).join("\n");
    expect(run([{ generation: "nope" }])).toContain("unknown car");
    expect(run([{ generation: explorer.slug, trims: ["st", "typo"] }])).toContain('unknown trim "typo"');
    expect(run([{ generation: explorer.slug, years: [1990, 1991] }])).toContain("matches no real");
  });
  it("rejects misspelled fields", () => expect(ItemSchema.safeParse({ ...intake, confidnce: "x" }).success).toBe(false));
});

describe("sample data", () => {
  it("fails validation if it sits with real items", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "content-"));
    try {
      // Only this item and the cars it needs: copying every item is slow on Windows.
      for (const folder of ["platforms", "vehicles"]) cpSync(path.join("content", folder), path.join(dir, folder), { recursive: true });
      mkdirSync(path.join(dir, "items"));
      const name = path.join("items", `${intake.slug}.json`);
      writeFileSync(path.join(dir, name), JSON.stringify({ ...JSON.parse(readFileSync(path.join("content", name), "utf8")), sample: true }));
      expect(loadContent(dir).problems.map((p) => p.message).join()).toContain("sample data");
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});

describe("tire load", () => {
  const setup = (load_index: number | null) => {
    const corner = { wheel: { diameter_in: null, width_in: null, offset_mm: null, bolt_pattern: null, center_bore_mm: null }, tire: { size: null, load_index, speed_rating: null } };
    return { ...intake, section: "wheels-tires", category: "tires", front: corner, rear: corner, fits: [{ generation: explorer.slug, years: [2025, 2025], trims: ["st"] }] } as unknown as Item;
  };
  const rated = (n: number) => ({ ...explorer, factory_tires: [{ trims: ["st"], years: [2025, 2025] as [number, number], size: "x", load_index: n }] });
  it("warns when unknown", () => expect(tireLoadWarnings(setup(null), explorer)[0]).toContain("not confirmed"));
  it("warns when the factory need is unknown", () => expect(tireLoadWarnings(setup(110), explorer)[0]).toContain("factory load requirement"));
  it("warns when below the factory need", () => expect(tireLoadWarnings(setup(100), rated(105))[0]).toContain("below"));
  it("stays quiet when it is enough", () => expect(tireLoadWarnings(setup(105), rated(105))).toEqual([]));
});

describe("tire calculator", () => {
  it("can read every factory size we list", () => {
    for (const g of content.generations) for (const f of g.factory_tires) expect(parseTire(f.size), `${g.slug} ${f.size}`).not.toBeNull();
  });
  it("reads sizes the way people write them", () => {
    for (const s of ["275/45R21", "P275/45R21", "275/45 zr 21", "275/45-21"]) expect(parseTire(s)).toEqual({ width: 275, aspect: 45, rim: 21 });
    for (const s of ["", "275", "275/45", "999/45R21", "275/45R99", "31x10.5R15"]) expect(parseTire(s)).toBeNull();
  });
  it("works out diameter and speed", () => {
    // 205 mm x 55% = 112.75 mm of sidewall; 16 in + 2 x 112.75 mm = 24.88 in
    expect(diameterIn(parseTire("205/55R16")!)).toBeCloseTo(24.88, 2);
    const c = compareTires(parseTire("205/55R16")!, parseTire("225/45R17")!);
    expect(c.diameterPct).toBeCloseTo(0.38, 1);
    expect(c.actualAt60).toBeGreaterThan(60);
    expect(c.widthMm).toBe(20);
  });
  it("moves wheel edges the right way", () => {
    expect(compareWheels({ widthIn: 8, offsetMm: 40 }, { widthIn: 8, offsetMm: 30 })).toEqual({ out: 10, in: -10 });
    expect(compareWheels({ widthIn: 8, offsetMm: 40 }, { widthIn: 9, offsetMm: 40 })).toEqual({ out: 12.7, in: 12.7 });
  });
  it("knows the load table and its limits", () => {
    expect(loadLb(91)).toBe(1356);
    expect(loadLb(100)).toBe(1764);
    expect(loadLb(126)).toBe(3748);
    expect([loadLb(69), loadLb(127), loadLb(90.5)]).toEqual([null, null, null]);
  });
});

describe("browsing a section", () => {
  const none = { category: "", bolts: false, hideUnfit: false };
  const slugs = (r: { i: { slug: string } }[]) => r.map((x) => x.i.slug);
  const items = [intake, cooler, adapter];
  it("lists every part, and what it is for, until a car is picked", () => {
    const all = browse(items, content.generations, null, {}, none);
    expect(all).toHaveLength(3);
    expect(all[0].cars).toEqual(["Ford Explorer", "Lincoln Aviator"]);
  });
  it("keeps only parts for the picked car", () => expect(slugs(browse(items, content.generations, miata, {}, none))).toEqual([cooler.slug, adapter.slug]));
  it("can hide what is not confirmed for this exact version", () => {
    const sel = { year: 2004, trim: "mazdaspeed" };
    expect(slugs(browse(items, content.generations, miata, sel, { ...none, hideUnfit: true }))).toEqual([adapter.slug]);
  });
  it("does not call a seller's word confirmed", () => {
    const wheel = item("velgen-classic5-v2-22x10-5-explorer-st"), sel = { year: 2024, trim: "st" };
    expect(slugs(browse([wheel], content.generations, explorer, sel, none))).toEqual([wheel.slug]);
    expect(browse([wheel], content.generations, explorer, sel, { ...none, hideUnfit: true })).toEqual([]);
    expect(fitLabel("fits", wheel.confidence)).toBe("Claimed to fit");
    expect(fitLabel("fits", intake.confidence)).toBe("Fits");
  });
  it("filters by type and bolt-on", () => {
    expect(slugs(browse(items, content.generations, null, {}, { ...none, category: "cooling" }))).toEqual([cooler.slug]);
    expect(slugs(browse(items, content.generations, null, {}, { ...none, bolts: true }))).toEqual([intake.slug]);
  });
  it("searches titles, brands and part numbers", () => {
    const find = (search: string) => slugs(browse([intake, cooler], content.generations, null, {}, { ...none, search }));
    if (intake.section !== "mods") throw new Error("the intake is a mod");
    expect(find(intake.part_number!.toLowerCase().replace("-", ""))).toEqual([intake.slug]);
    expect(find(`intake ${intake.brand}`)).toEqual([intake.slug]);
    expect(find("no such part")).toEqual([]);
  });
  it("judges fit the same from the short version of a part", () => {
    for (const i of items) for (const g of content.generations)
      expect(checkFit(forList(i), forPicker(g), {}).status).toBe(checkFit(i, g, {}).status);
  });
});

describe("picker", () => {
  const covered = [{ slug: miata.slug, make: "Mazda", model: "MX-5 Miata", vpic: ["MX-5"], years: [1999, 2005] as [number, number] }];
  it("replaces the government name with ours when covered", () =>
    expect(modelChoices("Mazda", 2001, ["626", "MX-5"], covered)).toEqual([{ label: "626", car: null }, { label: "MX-5 Miata", car: miata.slug }]));
  it("keeps it uncovered in other years, and points to ours", () => {
    expect(modelChoices("Mazda", 2010, ["MX-5"], covered)).toEqual([{ label: "MX-5", car: null }]);
    expect(otherYears("Mazda", "MX-5", covered)).toHaveLength(1);
  });
});

// Four-digit names such as a truck model are skipped: they look like any other number in the code.
it("keeps car names out of the code", async () => {
  const { globSync } = await import("node:fs");
  const names = new RegExp(`\\b(${[...new Set(content.generations.flatMap((g) => [g.make, g.model, ...g.aliases]))].filter((n) => n.length > 1 && !/^\d{4}$/.test(n)).join("|")})\\b`, "i");
  for (const f of globSync("src/**/*.{ts,tsx,css}")) expect(readFileSync(f, "utf8"), f).not.toMatch(names);
});
