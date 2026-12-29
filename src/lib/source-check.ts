import { configurations, judge } from "./fitment";
import { pageFacts } from "./page-facts";
import type { Generation, Item } from "./schema";

/** Compares a listing with its source pages. Reports differences and never decides who is right. */
export type Finding = { item: string; kind: "part-number" | "price" | "years" | "emissions"; message: string };
export type ReadPage = { url: string; html: string };
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** `complete` is false when some of the part's pages could not be read, so a missing year proves nothing. */
export function compare(item: Item, pages: ReadPage[], cars: Generation[], complete = true): Finding[] {
  const out: Finding[] = [];
  const add = (kind: Finding["kind"], message: string) => out.push({ item: item.slug, kind, message });
  const read = pages.map(({ url, html }) => ({ url, ...pageFacts(html, cars) }));

  const shop = item.section === "mods" ? read.find((p) => p.url === item.product_url) : undefined;
  if (item.section === "mods" && shop) {
    if (item.part_number && !plain(shop.text).includes(plain(item.part_number))) add("part-number", `Part number ${item.part_number} is not on the product page.`);
    if (item.price && !shop.prices.includes(item.price.usd) && shop.price !== item.price.usd)
      add("price", `We say $${item.price.usd}. The product page shows ${shop.price ? `$${shop.price}` : shop.prices.length ? shop.prices.slice(0, 4).map((p) => `$${p}`).join(", ") : "no price"}.`);
    const said = `${item.concerns.emissions ?? ""} ${item.concerns.street_legal ?? ""}`;
    for (const eo of shop.carbOrders) if (!said.includes(eo)) add("emissions", `The product page gives California approval number ${eo}, which we do not mention.`);
    if (shop.carbBlocked && !/california|carb/i.test(said)) add("emissions", "The product page says it is not approved for California, which we do not mention.");
  }

  // Pages about one part can cover different years, so compare with all of them together.
  // Swap sources often describe the car a part came from, so their years prove nothing about ours.
  for (const g of item.section === "swaps" ? [] : cars) {
    const ours = configurations(g).filter((c) => judge(item, g, c) === "fits").map((c) => c.year);
    const lines = read.flatMap((p) => p.fits).filter((f) => f.generation === g.slug);
    if (!ours.length || !lines.length) continue;
    const mine = [Math.min(...ours), Math.max(...ours)];
    const theirs = [Math.min(...lines.map((f) => f.years[0])), Math.max(...lines.map((f) => f.years[1]))];
    const theyListMore = theirs[0] < mine[0] || theirs[1] > mine[1];
    if (theyListMore || (complete && (theirs[0] > mine[0] || theirs[1] < mine[1])))
      add("years", `${g.make} ${g.model}: we say ${mine.join("-")}. The sources say ${theirs.join("-")}, counting only years we cover.`);
  }
  return out;
}
export const findingKey = (f: Finding) => `${f.item} | ${f.kind} | ${f.message}`;
