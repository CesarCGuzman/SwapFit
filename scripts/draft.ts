/**
 * Turns a product page into a draft listing for a person to finish.
 *
 *   npm run draft -- <link> --category suspension --source manufacturer
 *   npm run draft -- --file page.txt --category wheels --source manufacturer   (text from the "Copy for Claude" bookmark)
 *   npm run draft -- check <slug>      what is still missing
 *   npm run draft -- approve <slug>    move it to content/items, if nothing is missing
 */
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { makeDraft } from "../src/lib/draft";
import { loadContent } from "../src/lib/load";
import { pageFacts } from "../src/lib/page-facts";
import { checkContent } from "../src/lib/rules";
import { ItemSchema, type Generation } from "../src/lib/schema";
import { fetchPage } from "./lib/fetch-page";

const DIR = "drafts", ITEMS = "content/items";
const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args[i + 1]; };
const fail = (m: string): never => { console.error(m); process.exit(1); };
const exists = (f: string) => access(f).then(() => true, () => false);
const { content } = loadContent();

async function check(slug: string): Promise<string[]> {
  if (!/^[a-z0-9-]+$/.test(slug)) fail("Give the draft's slug, for example: npm run draft -- check my-part");
  const raw = await readFile(path.join(DIR, `${slug}.json`), "utf8").catch(() => fail(`No draft called "${slug}" in ${DIR}/`));
  let data: unknown;
  try { data = JSON.parse(raw); } catch (e) { return [`is not valid JSON: ${(e as Error).message}`]; }
  const r = ItemSchema.safeParse(data);
  if (!r.success) return r.error.issues.map((i) => `${i.path.join(".") || "file"}: ${i.message}`);
  if (r.data.slug !== slug) return ["file name must match the slug"];
  return checkContent({ ...content, items: [...content.items, r.data] }).filter((p) => p.where === slug).map((p) => p.message);
}
const report = (problems: string[]) => console.log(`\nStill to do (${problems.length}):\n${problems.map((p) => `  - ${p}`).join("\n")}`);

if (args[0] === "check" || args[0] === "approve") {
  const slug = args[1] ?? "", problems = await check(slug);
  if (problems.length) { report(problems); process.exit(1); }
  if (args[0] === "check") console.log(`Ready. Read it once more, then run: npm run draft -- approve ${slug}`);
  else {
    if (await exists(path.join(ITEMS, `${slug}.json`))) fail("A listing with that name already exists.");
    await rename(path.join(DIR, `${slug}.json`), path.join(ITEMS, `${slug}.json`));
    console.log(`Moved to ${ITEMS}/${slug}.json`);
  }
} else {
  const category = opt("category"), source = opt("source"), file = opt("file");
  if (!category || !source || !["oem", "manufacturer", "retailer"].includes(source)) fail("Give --category, and --source as manufacturer, oem or retailer. A store that only resells the part is a retailer.");
  let url = args[0]?.startsWith("http") ? args[0] : undefined, body: string, isHtml = true;
  if (file) {
    body = await readFile(file, "utf8");
    url ??= /^Link: (https?:\S+)$/m.exec(body)?.[1];
    isHtml = /^\s*</.test(body);
  } else {
    if (!url) fail("Give a link, or --file with a copied page.");
    const page = await fetchPage(url!);
    if (page.kind !== "page") fail(page.kind === "file" ? "That is a document, not a page." : `Could not read the page: ${page.why}. Copy it with the bookmark (docs/copy-a-page-for-claude.md) and use --file.`);
    body = (page as { body: string }).body;
  }
  if (!url) fail("The file has no link in it. Add the link to the command.");
  const facts = pageFacts(body, content.generations, isHtml);
  const draft = makeDraft(facts, { url: url!, category: category!, source: source as "manufacturer", today: new Date().toISOString().slice(0, 10) });
  const out = path.join(DIR, `${draft.slug}.json`);
  await mkdir(DIR, { recursive: true });
  if (await exists(out)) fail(`${out} already exists. Finish, rename or delete it first.`);
  await writeFile(out, JSON.stringify(draft, null, 2) + "\n");

  const name = (s: string) => { const g = content.generations.find((x: Generation) => x.slug === s)!; return `${g.make} ${g.model}`; };
  console.log(`Wrote ${out}\n\nWhat the page said:`);
  console.log(`  Part number: ${facts.partNumber ?? "not found"}\n  Price: ${facts.price ? `$${facts.price}` : `not certain${facts.prices.length ? ` (saw ${facts.prices.slice(0, 5).map((p) => `$${p}`).join(", ")})` : ""}`}`);
  for (const f of facts.fits) console.log(`  Fits ${name(f.generation)} ${f.years.join("-")}, from: "${f.line.slice(0, 160)}"`);
  if (!facts.fits.length) console.log("  No car we cover, with years, was found.");
  for (const m of facts.modification) console.log(`  Modification: "${m.slice(0, 200)}"`);
  if (facts.unsure.length) console.log(`\nRead these yourself. They mention a car we cover but are not a plain fitment line:\n${facts.unsure.slice(0, 8).map((l) => `  "${l.slice(0, 200)}"`).join("\n")}`);
  report(await check(draft.slug));
}
