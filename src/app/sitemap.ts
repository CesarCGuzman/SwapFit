import type { MetadataRoute } from "next";
import { getBuilds, getGenerations, getItems, getItemsFor } from "@/lib/data";
import { site } from "@/lib/site";

export const dynamic = "force-static";
/** Only pages with real content. Empty cars are left out on purpose. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cars = [];
  for (const g of await getGenerations()) if ((await getItemsFor(g)).some((i) => !i.sample)) cars.push(g);
  const items = (await getItems()).filter((i) => !i.sample);
  return [
    { url: `${site.url}/` },
    { url: `${site.url}/about/` },
    { url: `${site.url}/mods/` },
    { url: `${site.url}/wheels-tires/` },
    { url: `${site.url}/swaps/` },
    { url: `${site.url}/builds/` },
    { url: `${site.url}/my-build/` },
    ...(await getBuilds()).map((b) => ({ url: `${site.url}/builds/${b.slug}/`, lastModified: b.last_reviewed })),
    ...cars.map((g) => ({ url: `${site.url}/cars/${g.slug}/`, lastModified: g.last_reviewed })),
    ...items.map((i) => ({ url: `${site.url}/parts/${i.slug}/`, lastModified: i.last_reviewed })),
  ];
}
