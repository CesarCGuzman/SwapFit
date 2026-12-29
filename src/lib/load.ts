import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { z } from "zod";
import { BuildSchema, GenerationSchema, ItemSchema, PlatformSchema } from "./schema";
import { checkContent, type Content, type Problem } from "./rules";

/** Reads and checks the JSON files. Only data.ts and the validator should use this. */
export function loadContent(root = path.resolve("content"), withSamples = false): { content: Content; problems: Problem[] } {
  const problems: Problem[] = [];
  function read<T extends z.ZodType>(folder: string, schema: T): z.infer<T>[] {
    let names: string[] = [];
    try {
      names = readdirSync(path.join(root, folder)).filter((f) => f.endsWith(".json") && !f.startsWith("_"));
    } catch {
      return [];
    }
    return names.sort().flatMap((name) => {
      const where = `${folder}/${name}`;
      let raw: unknown;
      try {
        raw = JSON.parse(readFileSync(path.join(root, folder, name), "utf8"));
      } catch (e) {
        problems.push({ where, message: `is not valid JSON: ${(e as Error).message}` });
        return [];
      }
      const r = schema.safeParse(raw);
      if (!r.success) {
        for (const i of r.error.issues) problems.push({ where, message: `${i.path.join(".") || "file"}: ${i.message}` });
        return [];
      }
      if ((r.data as { slug: string }).slug !== name.slice(0, -5)) problems.push({ where, message: "file name must match the slug" });
      return [r.data];
    });
  }
  const items = read("items", ItemSchema);
  for (const i of items) if (i.sample) problems.push({ where: `items/${i.slug}`, message: "is sample data; move it to content/samples" });
  const samples = withSamples ? read("samples", ItemSchema) : [];
  for (const i of samples) if (!i.sample) problems.push({ where: `samples/${i.slug}`, message: 'must have "sample": true' });
  const content: Content = {
    platforms: read("platforms", PlatformSchema),
    generations: read("vehicles", GenerationSchema),
    items: [...items, ...samples],
    builds: read("builds", BuildSchema),
  };
  problems.push(...checkContent(content));
  return { content, problems };
}
