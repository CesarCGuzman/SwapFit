/**
 * Reads the source pages behind our parts and reports what no longer matches.
 * It never edits a listing.
 *
 *   npm run sources:check                  every part
 *   npm run sources:check -- --item <slug> one part
 *   npm run sources:check -- --accept      also mark today's differences as known
 *
 * Exits with 1 when there is something new to look at.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { loadContent } from "../src/lib/load";
import { compare, findingKey, type Finding } from "../src/lib/source-check";
import { fetchPage } from "./lib/fetch-page";

const STATE = "content/source-check.json";
type State = { known: Record<string, string>; files: Record<string, string> };
const args = process.argv.slice(2);
const only = args.includes("--item") ? args[args.indexOf("--item") + 1] : null;
const accept = args.includes("--accept");
const today = new Date().toISOString().slice(0, 10);

const { content, problems } = loadContent();
if (problems.length) throw new Error("Fix the content first: npm run validate");
const items = content.items.filter((i) => !only || i.slug === only);
if (!items.length) throw new Error(`No part called "${only}"`);
const state: State = await readFile(STATE, "utf8").then(JSON.parse, () => ({ known: {}, files: {} }));

const users = new Map<string, typeof items>();
for (const i of items) for (const s of i.sources) if (s.url) users.set(s.url, [...(users.get(s.url) ?? []), i]);

const found: (Finding | { item: string; kind: "gone" | "file"; message: string })[] = [];
const blocked: string[] = [];
const files: Record<string, string> = {};
const read = new Map<string, string>();
/** One site at a time per host, different hosts together. */
const hosts = Map.groupBy(users.keys(), (u) => new URL(u).host.replace(/^www\./, ""));
await Promise.all([...hosts.values()].map(async (urls) => {
  for (const url of urls) {
    const page = await fetchPage(url), mine = users.get(url)!;
    if (page.kind === "blocked") blocked.push(`${url} (${page.why})`);
    else if (page.kind === "gone") for (const i of mine) found.push({ item: i.slug, kind: "gone", message: `Source page is gone (${page.why}): ${url}` });
    else if (page.kind === "file") {
      files[url] = createHash("sha256").update(page.bytes).digest("hex").slice(0, 16);
      if (state.files[url] && state.files[url] !== files[url]) for (const i of mine) found.push({ item: i.slug, kind: "file", message: `Document changed (${files[url]}): ${url}` });
    } else read.set(url, page.body);
  }
}));
const refused = new Set(blocked.map((b) => b.split(" ")[0]));
for (const i of items) {
  const urls = i.sources.flatMap((s) => s.url ?? []);
  const pages = urls.flatMap((url) => (read.has(url) ? [{ url, html: read.get(url)! }] : []));
  found.push(...compare(i, pages, content.generations, !urls.some((u) => refused.has(u))));
}

const key = (f: (typeof found)[number]) => findingKey(f as Finding);
found.sort((a, b) => key(a).localeCompare(key(b)));
const fresh = found.filter((f) => !state.known[key(f)]);
console.log(`\nRead ${users.size - blocked.length} of ${users.size} source pages for ${items.length} parts.`);
console.log(fresh.length ? `\n${fresh.length} new difference(s) to look at:` : "\nNothing new to look at.");
for (const f of fresh) console.log(`  - ${f.item}: ${f.message}`);
if (found.length > fresh.length) console.log(`\n${found.length - fresh.length} known difference(s) not repeated here.`);
if (blocked.length) console.log(`\nCould not read these, so check them by hand:\n${blocked.map((b) => `  - ${b}`).join("\n")}`);

// New documents are recorded right away. A changed one stays flagged until accepted.
const next: State = { known: { ...state.known }, files: { ...state.files } };
for (const [u, h] of Object.entries(files)) if (accept || !next.files[u]) next.files[u] = h;
if (accept) for (const f of fresh) if (f.kind !== "file") next.known[key(f)] = today;
if (JSON.stringify(next) !== JSON.stringify(state)) await writeFile(STATE, JSON.stringify(next, null, 2) + "\n");
if (accept && fresh.length) console.log("\nMarked as known. Nothing in the listings was changed.");
else if (fresh.length) process.exitCode = 1;
