import { describe, expect, it } from "vitest";
import { crawlDelay, parseRobots, robotsAllow } from "../scripts/lib/fetch-page";
import { makeDraft } from "../src/lib/draft";
import { loadContent } from "../src/lib/load";
import { htmlToText, pageFacts, yearSpans } from "../src/lib/page-facts";
import { checkContent } from "../src/lib/rules";
import { ItemSchema, type Item } from "../src/lib/schema";
import { compare } from "../src/lib/source-check";

const { content } = loadContent();
const cars = content.generations;
const explorer = "ford-explorer-u625", miataNa = "mazda-mx-5-miata-na", miata = "mazda-mx-5-miata-nb";

describe("reading a product page", () => {
  it("reads the ways people write years", () => {
    expect(yearSpans("2020-2026 thing")).toEqual([[2020, 2026]]);
    expect(yearSpans("Thing ST 20-27 V6")).toEqual([[2020, 2027]]);
    expect(yearSpans("fits 2020, 2021, 2022, and 2023")).toEqual([[2020, 2023]]);
    expect(yearSpans("2022+ Thing")[0][0]).toBe(2022);
    for (const s of ["Part E10-35-051-03-22", "$20-26 off", "call 951-493-7101", "10-20% more"]) expect(yearSpans(s), s).toEqual([]);
  });
  it("finds cars, trims and engines, and stays inside the years we cover", () => {
    const { fits } = pageFacts("<li>2020-2027 Ford Explorer ST 3.0L AWD</li><li>1990-2005 Mazda Miata</li>", cars);
    expect(fits.map(({ line, ...f }) => f)).toEqual([
      { generation: explorer, years: [2020, 2026], trims: ["st"], engines: ["3-0-ecoboost"] },
      { generation: miataNa, years: [1990, 1997], trims: [], engines: [] },
      { generation: miata, years: [1999, 2005], trims: [], engines: [] },
    ]);
  });
  it("never turns a warning, a review or another product into a fit", () => {
    const f = pageFacts("<p>Does not fit the 2022 Aviator</p><p>I bought these for my 2022 Aviator</p><h2>You may also like</h2><p>Bar for Explorer ST 20-26</p>", cars);
    expect(f.fits).toEqual([]);
    expect(f.unsure).toHaveLength(2);
  });
  it("needs the make beside a model that is only a number", () => {
    expect(pageFacts("<p>86 sold in 2019</p>", cars).fits).toEqual([]);
    expect(pageFacts("<p>2017-2020 Toyota 86</p>", cars).fits).toHaveLength(1);
  });
  it("drops scripts and reads entities", () => expect(htmlToText("<script>x</script><p>A &amp; B&#39;s</p>")).toBe("A & B's"));
  it("waits as long as a site asks", () => {
    expect(crawlDelay("User-agent: x\nCrawl-delay: 9\n\nUser-agent: *\nDisallow: /a\nCrawl-delay: 5")).toBe(5000);
    expect(crawlDelay("User-agent: x\nCrawl-delay: 9")).toBe(0);
    expect(crawlDelay("User-agent: *\nCrawl-delay: 9999")).toBe(30_000);
  });
  it("obeys robots.txt", () => {
    const r = parseRobots("User-agent: other\nDisallow: /\n\nUser-agent: *\nDisallow: /cart\nDisallow: /*.pdf$\nAllow: /cart/help");
    expect(["/", "/cart/x", "/cart/help", "/a.pdf", "/a.pdf?x"].map((p) => robotsAllow(r, p))).toEqual([true, false, true, false, true]);
  });
});

describe("source checker", () => {
  const url = "https://example.com/p";
  const listing = {
    ...structuredClone(content.items.find((i) => i.slug === "afe-momentum-gt-intake-3-0-ecoboost")!),
    product_url: url, part_number: "AB-123", price: { usd: 100, checked: "2026-01-01", seller: "x" },
    concerns: { warranty: null, emissions: null, street_legal: null },
    does_not_fit: [], unconfirmed: [], fits: [{ generation: explorer, years: [2020, 2023], trims: ["st"] }],
  } as unknown as Item;
  const run = (lines: string[], complete = true) => compare(listing, [{ url, html: lines.map((l) => `<p>${l}</p>`).join("") }], cars, complete).map((f) => f.kind);
  it("is quiet when the page agrees", () => expect(run(["AB 123", "$100.00", "2020-2023 Ford Explorer ST"])).toEqual([]));
  it("notices new years, a new price, a missing part number and a California notice", () =>
    expect(run(["AB-999", "$120.00", "2020-2026 Ford Explorer ST", "This is not currently CARB exempt"])).toEqual(["part-number", "price", "emissions", "years"]));
  it("does not read missing years as a change when a page was blocked", () => {
    const page = ["AB-123", "$100", "2021-2022 Ford Explorer ST"];
    expect(run(page)).toEqual(["years"]);
    expect(run(page, false)).toEqual([]);
  });
});

describe("draft maker", () => {
  const page = `<script type="application/ld+json">{"@type":"Product","name":"Test Springs","brand":{"name":"Acme"},"mpn":"X-1","offers":{"price":"99.50"}}</script><p>2020-2022 Ford Explorer ST</p><p>2020-2022 Lincoln Aviator</p>`;
  const o = { url: "https://example.com/p", category: "suspension", source: "retailer", today: "2026-01-01" } as const;
  const draft = makeDraft(pageFacts(page, cars), o);
  it("fills in only what the page says", () => {
    expect(ItemSchema.safeParse(draft).success).toBe(true);
    expect(draft).toMatchObject({ slug: "test-springs", brand: "Acme", part_number: "X-1", price: { usd: 99.5 }, safety_critical: true, confidence: "unverified", difficulty: null, required_parts: null });
    expect(makeDraft(pageFacts("<p>Nothing</p>", cars), o)).toMatchObject({ part_number: null, price: null, fits: [] });
  });
  it("cannot be published until a person finishes it", () => {
    const left = checkContent({ ...content, items: [...content.items, draft] }).map((p) => p.message).join("\n");
    expect(left).toContain("TODO: what it is");
    expect(left).toContain("names no trim or engine");
  });
  it("rejects a category that does not exist", () => expect(() => makeDraft(pageFacts(page, []), { ...o, category: "x" })).toThrow("Unknown category"));
});
