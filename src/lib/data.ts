import "server-only";
import { loadContent } from "./load";
import { isRelevant } from "./fitment";
import type { Generation, Item, Platform } from "./schema";

/**
 * The only way pages read content. To move to a database later, rewrite this
 * file and keep the function signatures. They are async for that reason.
 */
let cache: ReturnType<typeof loadContent>["content"] | null = null;
function all() {
  if (cache) return cache;
  // Samples are visible in development only, never in a production build.
  const { content, problems } = loadContent(undefined, process.env.NODE_ENV === "development");
  if (problems.length) throw new Error("Content problems:\n" + problems.map((p) => `- ${p.where}: ${p.message}`).join("\n"));
  if (process.env.NODE_ENV === "production") cache = content;
  return content;
}

export async function getGenerations(): Promise<Generation[]> { return all().generations; }
export async function getGeneration(slug: string): Promise<Generation | undefined> { return all().generations.find((g) => g.slug === slug); }
export async function getPlatform(slug: string): Promise<Platform | undefined> { return all().platforms.find((p) => p.slug === slug); }
export async function getItems(): Promise<Item[]> { return all().items; }
export async function getItemsIn(section: Item["section"]): Promise<Item[]> { return all().items.filter((i) => i.section === section); }
export async function getItem(slug: string): Promise<Item | undefined> { return all().items.find((i) => i.slug === slug); }
export async function getItemsFor(g: Generation): Promise<Item[]> { return all().items.filter((i) => isRelevant(i, g)); }
export async function getSiblings(g: Generation): Promise<Generation[]> {
  return all().generations.filter((x) => x.platform === g.platform && x.slug !== g.slug);
}
