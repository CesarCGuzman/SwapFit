import { loadContent } from "../src/lib/load";

const { content, problems } = loadContent(undefined, true);
if (problems.length) {
  console.error(`\n${problems.length} problem(s) found:\n`);
  for (const p of problems) console.error(`  x ${p.where}: ${p.message}`);
  process.exit(1);
}
const real = content.items.filter((i) => !i.sample).length;
console.log(`OK: ${content.generations.length} cars, ${content.platforms.length} platforms, ${real} items, ${content.items.length - real} samples, ${content.builds.length} builds.`);
