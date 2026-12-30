import { asset } from "@/lib/base-path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuildList } from "@/components/build-list";
import { HubItems } from "@/components/hub-items";
import { Sources } from "@/components/sources";
import { getBuildsFor, getGeneration, getGenerations, getItemsFor, getPlatform, getSiblings } from "@/lib/data";
import { forList, forPicker } from "@/lib/slim";
import { carName, yearRange } from "@/lib/labels";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export async function generateStaticParams() { return (await getGenerations()).map((g) => ({ slug: g.slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await getGeneration((await params).slug);
  if (!g) return {};
  const items = await getItemsFor(g);
  return {
    title: `${carName(g)} mods and parts that fit`,
    description: `Parts for the ${carName(g)}, with the source and confidence shown for every fitment claim.`,
    alternates: { canonical: `/cars/${g.slug}/` },
    // A car with nothing to show yet stays out of search engines.
    robots: items.length ? undefined : { index: false },
  };
}

export default async function CarPage({ params }: Props) {
  const g = await getGeneration((await params).slug);
  if (!g) notFound();
  const [items, siblings, platform, builds] = await Promise.all([getItemsFor(g), getSiblings(g), getPlatform(g.platform), getBuildsFor(g)]);
  return (
    <>
      <div className={g.photo ? "bg-[#15191c] text-white md:grid md:grid-cols-2" : ""}>
        {g.photo && (
          <img src={asset(g.photo.file)} srcSet={`${asset(g.photo.file.replace(".webp", "-sm.webp"))} 900w, ${asset(g.photo.file)} ${g.photo.width}w`} sizes="(min-width: 768px) 50vw, 100vw"
            alt={g.photo.alt} width={g.photo.width} height={g.photo.height} fetchPriority="high"
            className="h-80 w-full object-cover object-[50%_52%] md:order-2 md:h-[34rem]" />
        )}
        <div className={g.photo ? "px-5 py-10 md:self-end md:justify-self-end md:w-full md:max-w-[36rem]" : "wrap py-12"}>
          <p className="text-lg">{yearRange(g.years)} {g.name}</p>
          <h1 className="mt-1 text-5xl sm:text-7xl">{g.make} {g.model}</h1>
          <p className="mt-4 max-w-prose text-lg">{g.summary}</p>
          {siblings.length > 0 && (
            <p className="mt-4 max-w-prose">Shares the {platform?.name} platform with {siblings.map((s, i) => (
              <span key={s.slug}>{i > 0 && (i === siblings.length - 1 ? " and " : ", ")}<Link href={`/cars/${s.slug}/`} className="underline">{carName(s)}</Link></span>
            ))}. A shared platform does not mean every part swaps over.</p>
          )}
        </div>
      </div>
      <HubItems g={forPicker(g)} items={items.map(forList)} />
      {builds.length > 0 && <section aria-labelledby="builds" className="wrap mt-14"><h2 id="builds">Builds</h2><BuildList builds={builds} cars={[g]} /></section>}
      <div className="wrap mt-16 grid gap-12 md:grid-cols-2">
        {g.gaps.length > 0 && (
          <section><h2>What we haven&apos;t confirmed</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5">{g.gaps.map((x) => <li key={x}>{x}</li>)}</ul></section>
        )}
        <Sources title="Where the car details come from" sources={g.sources} reviewed={g.last_reviewed} />
      </div>
    </>
  );
}
