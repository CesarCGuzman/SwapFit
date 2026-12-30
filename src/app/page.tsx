import { asset } from "@/lib/base-path";
import Link from "next/link";
import { CarPicker } from "@/components/car-picker";
import { toCovered } from "@/lib/covered";
import { getGenerations, getItemsFor } from "@/lib/data";
import { yearRange } from "@/lib/labels";
import { site } from "@/lib/site";

export default async function Home() {
  const cars = await getGenerations();
  const counts = await Promise.all(cars.map(async (g) => (await getItemsFor(g)).length));
  return (
    <>
      <section className="relative isolate bg-[#15191c] text-white">
        <img src={asset(site.hero.file)} srcSet={`${asset(site.hero.file.replace(".webp", "-sm.webp"))} 900w, ${asset(site.hero.file)} 1920w`} sizes="100vw"
          alt={site.hero.alt} width={site.hero.width} height={site.hero.height} fetchPriority="high"
          className="h-[32vh] min-h-56 w-full object-cover object-[60%_92%] sm:h-[60vh]" />
        <div className="wrap py-8 sm:py-10">
          <h1 className="text-5xl sm:text-7xl">{site.tagline}</h1>
          <p className="mt-3 max-w-prose text-lg">Pick your car to see which parts fit, what else you need, and where that information came from.</p>
          <div className="mt-6"><CarPicker covered={toCovered(cars)} lastYear={new Date().getFullYear() + 1} /></div>
        </div>
      </section>
      <section id="cars" className="wrap mt-14 scroll-mt-6">
        <h2>Cars we cover</h2>
        <p className="mt-2 max-w-prose text-soft">We go deep on a few cars instead of guessing about all of them.</p>
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {cars.map((g, i) => (
            <li key={g.slug}>
              <Link href={`/cars/${g.slug}/`} className="group grid gap-x-6 py-4 sm:grid-cols-[8rem_1fr_auto] sm:items-baseline">
                <span className="text-soft tabular-nums">{yearRange(g.years)}</span>
                <span className="font-display text-3xl font-bold group-hover:underline">{g.make} {g.model}</span>
                <span>{counts[i] === 0 ? "No parts yet" : counts[i] === 1 ? "1 part" : `${counts[i]} parts`}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
