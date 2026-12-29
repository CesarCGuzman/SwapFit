/**
 * Refreshes the cached year/make/model list from the free NHTSA vPIC API.
 *
 *   npm run vehicles:update                 everything not fetched yet
 *   npm run vehicles:update -- --from 2027  re-check 2027 onward for every make
 *   npm run vehicles:update -- --make Ford  one make, from scratch
 *
 * NHTSA limits automated traffic, so this makes one slow request at a time and
 * stops (keeping finished makes) if it is told to back off. Run it again later
 * to continue. The site itself never calls NHTSA while someone is browsing.
 */
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const API = "https://vpic.nhtsa.dot.gov/api/vehicles";
const OUT = path.resolve("public/data/vehicles");
const PAUSE_MS = 1200;
const FIRST_YEAR = 1981;
const LAST_YEAR = new Date().getFullYear() + 1;
const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const onlyMake = arg("--make");
const from = Number(arg("--from") ?? FIRST_YEAR);
if (!Number.isInteger(from) || from < FIRST_YEAR || from > LAST_YEAR) throw new Error(`--from must be ${FIRST_YEAR} to ${LAST_YEAR}`);

type Make = { id: number; name: string };
type Cached = { make: string; source: string; fetched: string; years: Record<string, string[]> };
class BackOff extends Error {}
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function models(id: number, rest: string): Promise<string[]> {
  for (let attempt = 1; ; attempt++) {
    await sleep(PAUSE_MS);
    try {
      const res = await fetch(`${API}/GetModelsForMakeIdYear/makeId/${id}/${rest}?format=json`, { signal: AbortSignal.timeout(30_000) });
      if (res.status === 403 || res.status === 429) throw new BackOff(`NHTSA asked us to slow down (HTTP ${res.status}). Try again in an hour.`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { Results: { Make_ID: number; Model_Name: string }[] };
      return body.Results.filter((r) => r.Make_ID === id).map((r) => r.Model_Name.trim());
    } catch (e) {
      if (e instanceof BackOff || attempt === 3) throw e;
      await sleep(attempt * 10_000);
    }
  }
}

async function writeIndex(makes: Make[]) {
  const have = new Set(await readdir(OUT));
  const list = makes.filter((m) => have.has(`${slug(m.name)}.json`)).map((m) => ({ name: m.name, slug: slug(m.name) }));
  list.sort((a, b) => a.name.localeCompare(b.name));
  await writeFile(path.join(OUT, "index.json"), JSON.stringify(list));
}

const { makes } = JSON.parse(await readFile("content/makes.json", "utf8")) as { makes: Make[] };
await mkdir(OUT, { recursive: true });
try {
  for (const make of makes) {
    if (onlyMake && make.name.toLowerCase() !== onlyMake.toLowerCase()) continue;
    const file = path.join(OUT, `${slug(make.name)}.json`);
    const old: Cached | null = await readFile(file, "utf8").then(JSON.parse, () => null);
    if (old && !onlyMake && from === FIRST_YEAR) continue;

    // Year lists mix in motorcycles, trailers and bare chassis, so keep only
    // models NHTSA also lists as a car, SUV/van or pickup.
    const road = new Set<string>();
    for (const type of ["car", "mpv", "truck"]) for (const m of await models(make.id, `vehicletype/${type}`)) road.add(m);

    const years: Cached["years"] = old && from > FIRST_YEAR ? { ...old.years } : {};
    for (let y = old ? from : FIRST_YEAR; y <= LAST_YEAR; y++) {
      const found = [...new Set(await models(make.id, `modelyear/${y}`))].filter((m) => road.has(m));
      found.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
      if (found.length) years[y] = found;
      else delete years[y];
    }
    // Written only once the whole make succeeded, so a failure never leaves half a list.
    const data: Cached = { make: make.name, source: "NHTSA vPIC", fetched: new Date().toISOString().slice(0, 10), years };
    await writeFile(file, JSON.stringify(data));
    await writeIndex(makes);
    console.log(`${make.name}: ${Object.keys(years).length} years`);
  }
  console.log("Done.");
} catch (e) {
  console.error(`Stopped: ${(e as Error).message}\nFinished makes were saved. Run the same command again later to continue.`);
  process.exitCode = 1;
}
