import type { Generation } from "./schema";

/** Pulls checkable facts out of a product page. Only what the page states: anything missing is null or empty. */
export type YearSpan = [number, number];
export type FitLine = { generation: string; years: YearSpan; trims: string[]; engines: string[]; line: string };
export type PageFacts = {
  title: string | null;
  brand: string | null;
  partNumber: string | null;
  price: number | null;
  prices: number[];
  fits: FitLine[];
  /** Mentions a covered car but reads like a warning or a review, so a person has to read it. */
  unsure: string[];
  carbOrders: string[];
  carbBlocked: boolean;
  modification: string[];
  text: string;
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", reg: "", trade: "" };
export const decode = (s: string) =>
  s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, d, x, n) => (d ? String.fromCodePoint(Number(d)) : x ? String.fromCodePoint(parseInt(x, 16)) : ENTITIES[n.toLowerCase()] ?? all));

export function htmlToText(html: string): string {
  const body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|nav|footer|template)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<(br|\/?(p|li|tr|h\d|div|td|th|option|dt|dd|section|ul))\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const lines = decode(body).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  return lines.filter((l, i) => l !== lines[i - 1]).join("\n");
}

const LAST = new Date().getFullYear() + 2;
const full = (y: string) => (y.length === 4 ? Number(y) : Number(y) >= 60 ? 1900 + Number(y) : 2000 + Number(y));
/** "2020-2026", "20-26", "2022+", "2022 and newer", "2020, 2021 and 2022". Open-ended spans end two years from now. */
export function yearSpans(line: string): YearSpan[] {
  const ok = ([a, b]: YearSpan) => a <= b && a >= 1950 && b <= LAST;
  const ranges = (re: RegExp) => [...line.matchAll(re)].map((m): YearSpan => [full(m[1]), full(m[2])]).filter(ok);
  const found = ranges(/(?<![\w-])((?:19|20)\d\d)\s?[-–]\s?((?:19|20)\d\d|\d\d)(?![\w-])/g);
  for (const m of line.matchAll(/(?<![\w-])((?:19|20)\d\d)\s?(?:\+|and (?:newer|up)|-\s?present)/gi)) found.push([Number(m[1]), LAST]);
  if (found.length) return found;
  const short = ranges(/(?<![\w.$/-])(\d\d)\s?[-–]\s?(\d\d)(?![\w%/-])/g);
  if (short.length) return short;
  const single = [...line.matchAll(/(?<![\w-])((?:19|20)\d\d)(?![\w-])/g)].map((m) => Number(m[1])).filter((y) => y >= 1950 && y <= LAST);
  return single.length ? [[Math.min(...single), Math.max(...single)]] : [];
}

const has = (line: string, name: string) => new RegExp(`(?<![\\w])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w])`, "i").test(line);
const DOUBT = /\b(not|cannot|except|excluding|excludes|without|unless)\b|n't\b|\b(I|my|mine)\b/i;

export function fitLines(text: string, cars: Generation[]): { fits: FitLine[]; unsure: string[] } {
  const fits = new Map<string, FitLine>(), unsure = new Set<string>();
  for (const line of text.split("\n")) {
    const spans = line.length > 400 ? [] : yearSpans(line);
    if (!spans.length) continue;
    for (const g of cars) {
      // A model that is only a number, or shared words, needs the make beside it.
      const named = [g.model, ...g.aliases].some((n) => has(line, n) && (/[a-z]/i.test(n) || has(line, g.make)));
      if (!named) continue;
      for (const [a, b] of spans) {
        const years: YearSpan = [Math.max(a, g.years[0]), Math.min(b, g.years[1])];
        if (years[0] > years[1]) continue;
        if (DOUBT.test(line)) { unsure.add(line); continue; }
        const trims = g.trims.filter((t) => has(line, t.name)).map((t) => t.slug);
        const size = /(?<![\d.])(\d\.\d)\s?L?(?![\d.])/i.exec(line)?.[1];
        const engines = size ? g.engines.filter((e) => e.name.startsWith(size)).map((e) => e.slug) : [];
        const f = { generation: g.slug, years, trims, engines: engines.length === g.engines.length ? [] : engines, line };
        fits.set(JSON.stringify([f.generation, years, trims, f.engines]), f);
      }
    }
  }
  return { fits: [...fits.values()], unsure: [...unsure] };
}

type Product = { name?: unknown; brand?: unknown; mpn?: unknown; sku?: unknown; offers?: unknown };
function productData(html: string): Product | null {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const queue: unknown[] = [JSON.parse(m[1])];
      while (queue.length) {
        const x = queue.shift();
        if (Array.isArray(x)) queue.push(...x);
        else if (x && typeof x === "object") {
          const o = x as Record<string, unknown>;
          if ([o["@type"]].flat().includes("Product")) return o;
          if (o["@graph"]) queue.push(o["@graph"]);
        }
      }
    } catch { /* broken markup: fall back to the visible text */ }
  }
  return null;
}
const str = (x: unknown): string | null => (typeof x === "string" && x.trim() ? decode(x).trim() : typeof x === "number" ? String(x) : null);

export function pageFacts(source: string, cars: Generation[], isHtml = true): PageFacts {
  const all = isHtml ? htmlToText(source) : source;
  // Stop before other products: their years and prices are not about this part.
  const cut = all.search(/^(you may also like|related products|customers also|similar products|recently viewed|recommended products)/im);
  const text = cut > 0 ? all.slice(0, cut) : all;
  const p = isHtml ? productData(source) : null;
  const offer = [p?.offers].flat()[0] as { price?: unknown; lowPrice?: unknown } | undefined;
  const offerPrice = Number(offer?.price ?? offer?.lowPrice);
  const prices = [...new Set([...text.matchAll(/\$\s?(\d[\d,]*(?:\.\d\d)?)/g)].map((m) => Number(m[1].replaceAll(",", ""))).filter((n) => n > 0))];
  const labelled = /^(?:part\s?(?:#|number|no\.?)|mpn|model)\s*:?\s*\n?\s*([A-Z0-9][A-Z0-9.-]*\d[A-Z0-9.-]*)$/im.exec(text)?.[1] ?? null;
  const brand = p?.brand && typeof p.brand === "object" ? str((p.brand as { name?: unknown }).name) : str(p?.brand);
  const heading = isHtml ? /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(source)?.[1] : /^Page: (.+)$/m.exec(source)?.[1];
  const modification = text.split("\n").filter((l) => l.length < 300 && /\b(requires?|must|need(?:s|ed)?)\b.*\b(cut|cutting|drill|drilling|trimming|grind|grinding|weld|welding|modif\w+)\b/i.test(l));
  return {
    title: str(p?.name) ?? (heading ? htmlToText(heading).replaceAll("\n", " ") || null : null),
    brand,
    partNumber: labelled ?? str(p?.mpn),
    price: offerPrice > 0 ? offerPrice : null,
    prices,
    ...fitLines(text, cars),
    carbOrders: [...new Set([...text.matchAll(/\bD-\d{2,4}-\d{1,3}\b/g)].map((m) => m[0]))],
    carbBlocked: /not (?:currently )?(?:a )?carb[- ](?:exempt|approved|legal|compliant)|not (?:for sale|legal)[^\n]{0,60}\bcalifornia\b/i.test(text),
    modification: [...new Set(modification)].slice(0, 3),
    text,
  };
}
