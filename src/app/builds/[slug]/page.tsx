import { asset } from "@/lib/base-path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildCar } from "@/components/build-list";
import { ConfidenceMark, FitMark } from "@/components/marks";
import { getBuild, getBuilds, getGeneration, getItems } from "@/lib/data";
import { checkFit } from "@/lib/fitment";
import { SAFETY_CATEGORIES } from "@/lib/schema";
import { categoryLabel, longDate } from "@/lib/labels";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export async function generateStaticParams() { return (await getBuilds()).map((b) => ({ slug: b.slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getBuild((await params).slug);
  return b ? { title: b.title, description: b.summary, alternates: { canonical: `/builds/${b.slug}/` } } : {};
}

export default async function BuildPage({ params }: Props) {
  const b = await getBuild((await params).slug);
  const g = b && (await getGeneration(b.generation));
  if (!b || !g) notFound();
  const items = await getItems();
  const [hero, ...more] = b.photos;
  return (
    <article>
      {hero && <div className="bg-[#15191c]"><img src={asset(hero.file)} srcSet={`${asset(hero.file.replace(".webp", "-sm.webp"))} 900w, ${asset(hero.file)} ${hero.width}w`} sizes="100vw"
        alt={hero.alt} width={hero.width} height={hero.height} fetchPriority="high" className="h-[40vh] min-h-64 w-full object-cover object-[60%_85%] sm:h-[60vh]" /></div>}
      <div className="wrap py-10">
        <p><Link href={`/cars/${g.slug}/`} className="underline">{buildCar(b, g)}</Link>, {g.engines.find((e) => e.slug === b.engine)!.name}</p>
        <h1 className="mt-2 max-w-4xl text-5xl sm:text-6xl">{b.title}</h1>
        <p className="mt-4 max-w-prose text-lg">{b.summary}</p>
      </div>
      <div className="wrap grid gap-x-16 gap-y-12 lg:grid-cols-[1.4fr_1fr]">
        <section className="min-w-0">
          <h2>What is on it</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {b.parts.map((p) => {
              const item = items.find((i) => i.slug === p.item);
              return (
                <li key={p.name} className="py-5">
                  <p className="text-soft">{categoryLabel(p.category)}</p>
                  <h3>{item ? <Link href={`/parts/${item.slug}/`} className="underline">{p.name}</Link> : p.name}</h3>
                  {p.details.length > 0 && <dl className="mt-2">{p.details.map((d) => (
                    <div key={d.label} className="grid grid-cols-[8rem_1fr] gap-4 py-1"><dt className="text-soft">{d.label}</dt><dd>{d.value ?? <span className="text-soft">Not confirmed</span>}</dd></div>
                  ))}</dl>}
                  {item
                    ? <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1"><FitMark status={checkFit(item, g, b).status} confidence={item.confidence} /><ConfidenceMark level={item.confidence} /></div>
                    : <p className="mt-2 max-w-prose">We have no fitment listing for this yet, so all we have is that this owner runs it.</p>}
                  {!item && SAFETY_CATEGORIES.includes(p.category) && <p className="mt-1 font-semibold text-stop">Safety-critical part. Check it with the maker before you copy it.</p>}
                </li>
              );
            })}
          </ul>
        </section>
        <div className="min-w-0 space-y-6">
          <section>
            <h2>Where this comes from</h2>
            <p className="mt-4">Owner: {b.owner}. They gave us this list on {longDate(b.told_us)}, and we have not inspected the car.</p>
            <p className="mt-3 text-sm text-soft">Last reviewed {longDate(b.last_reviewed)}</p>
            {b.photos.length > 0 && <p className="mt-1 text-sm text-soft">Photos: {[...new Set(b.photos.map((x) => x.credit))].join(", ")}</p>}
          </section>
          {more.map((x) => <img key={x.file} src={asset(x.file.replace(".webp", "-sm.webp"))} alt={x.alt} width={x.width} height={x.height} loading="lazy" className="h-auto w-full" />)}
        </div>
      </div>
    </article>
  );
}
