import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfidenceMark } from "@/components/marks";
import { MyFit } from "@/components/my-fit";
import { Sources } from "@/components/sources";
import { getBuildsWith, getGenerations, getItem, getItems } from "@/lib/data";
import { carsFor, fitTable } from "@/lib/fitment";
import { CONFIDENCE_LABEL, FIT_TYPE_LABEL, SECTION_LABEL, carName, categoryLabel, fitLabel, isWeak, longDate, usd, yearRange } from "@/lib/labels";
import type { Item } from "@/lib/schema";
import { tireLoadWarnings } from "@/lib/tires";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export async function generateStaticParams() { return (await getItems()).map((i) => ({ slug: i.slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await getItem((await params).slug);
  if (!i) return {};
  const cars = [...new Set(carsFor(i, await getGenerations()).map((g) => `${g.make} ${g.model}`))];
  return {
    title: i.universal ? i.title : `${i.title} fitment for ${cars.join(" and ")}`,
    description: i.summary,
    alternates: { canonical: `/parts/${i.slug}/` },
    robots: i.sample ? { index: false } : undefined,
  };
}

/** Keeps "Stage-2" and "2015-2023" on one line. */
const keepTogether = (t: string) => t.split(/(\S+-\S+)/).map((w, n) => (n % 2 && w.length < 14 ? <span key={n} className="whitespace-nowrap">{w}</span> : w));

const NC = <span className="text-soft">Not confirmed</span>;
type Row = [string, React.ReactNode];

function specs(i: Item): Row[] {
  const val = (v: string | number | null, unit = "") => (v === null ? NC : `${v}${unit}`);
  if (i.section === "mods")
    return [
      ["Brand", i.brand],
      ["Part number", val(i.part_number)],
      ["Price", i.price ? `About ${usd(i.price.usd)} at ${i.price.seller}, checked ${longDate(i.price.checked)}` : NC],
      ["Power", i.power.length ? i.power.map((p) => <span key={p.claim} className="block">{p.claim} ({p.basis === "manufacturer-claim" ? "manufacturer claim, not independently tested" : "independent test"})</span>) : NC],
    ];
  if (i.section === "swaps")
    return [
      ["Comes from", i.donors.join(", ")],
      ["OEM part numbers", i.oem_part_numbers.length ? i.oem_part_numbers.map((n) => <span key={n.number} className="block">{n.number} ({n.part})</span>) : NC],
      ["Programming", val(i.programming)],
    ];
  return [
    ...(["front", "rear"] as const).flatMap((end): Row[] => {
      const { wheel: w, tire: t } = i[end];
      const E = end === "front" ? "Front" : "Rear";
      return [
        [`${E} wheel`, w.diameter_in && w.width_in ? `${w.diameter_in} x ${w.width_in} in` : NC],
        [`${E} offset`, val(w.offset_mm, " mm")],
        [`${E} bolt pattern`, val(w.bolt_pattern)],
        [`${E} center bore`, val(w.center_bore_mm, " mm")],
        [`${E} tire`, t.size ?? NC],
        [`${E} load index and speed rating`, t.load_index === null && !t.speed_rating ? NC : `${t.load_index ?? "?"}${t.speed_rating ?? ""}`],
      ];
    }),
    ["Suspension height", val(i.suspension_height)], ["Rubbing", val(i.rubbing)], ["Spacers", val(i.spacers)], ["Brake clearance", val(i.brake_clearance)],
  ];
}

function Parts({ title, list, none }: { title: string; list: Item["required_parts"]; none: string }) {
  return (
    <div>
      <h3>{title}</h3>
      {list === null ? <p className="mt-2 text-soft">Not confirmed</p> : !list.length ? <p className="mt-2">{none}</p> : (
        <ul className="mt-2 space-y-2">
          {list.map((p) => (
            <li key={p.name}><span className="font-semibold">{p.item ? <Link className="underline" href={`/parts/${p.item}/`}>{p.name}</Link> : p.name}</span><br />{p.why}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function PartPage({ params }: Props) {
  const i = await getItem((await params).slug);
  if (!i) notFound();
  const [all, builds] = await Promise.all([getGenerations(), getBuildsWith(i)]);
  const relevant = carsFor(i, all);
  const platforms = new Set(relevant.map((g) => g.platform));
  const cars = all.filter((g) => platforms.has(g.platform));
  const loadWarnings = [...new Set(relevant.flatMap((g) => tireLoadWarnings(i, g)))];

  return (
    <article>
      <div className="wrap py-10">
        <p>{SECTION_LABEL[i.section]}: {categoryLabel(i.category)}</p>
        <h1 className="mt-2 max-w-4xl text-5xl sm:text-6xl">{keepTogether(i.title)}</h1>
        {i.sample && <p className="mt-3 inline-block bg-paint px-3 py-1 font-semibold text-[#15191c]">Sample data, not a real part</p>}
        <p className="mt-4 max-w-prose text-lg">{i.summary}</p>
      </div>
      <MyFit item={i} cars={cars} />
      {(i.safety_critical || loadWarnings.length > 0) && (
        <div className="bg-[#a3231b] text-white"><div className="wrap space-y-1 py-4">
          {i.safety_critical && <p><strong>Safety-critical.</strong> A wrong fit here can cause a crash. Have a qualified shop check the parts and the work.</p>}
          {loadWarnings.map((w) => <p key={w}>{w}</p>)}
        </div></div>
      )}
      <div className="wrap mt-12 grid gap-x-16 gap-y-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-14">
          <section>
            <h2>What it takes to fit</h2>
            <p className="mt-4 font-semibold">{FIT_TYPE_LABEL[i.fit_type]}</p>
            {i.fit_notes && <p className="mt-1 max-w-prose">{i.fit_notes}</p>}
            <div className="mt-6 grid gap-8 sm:grid-cols-2">
              <Parts title="You also need" list={i.required_parts} none="Nothing else." />
              <Parts title="Worth adding" list={i.recommended_parts} none="Nothing in particular." />
              <Parts title="Conflicts with" list={i.conflicts} none="No known conflicts." />
              <div><h3>Known problems</h3>{i.known_problems ? <ul className="mt-2 space-y-2">{i.known_problems.map((k) => <li key={k}>{k}</li>)}</ul> : <p className="mt-2 text-soft">None found in our sources so far</p>}</div>
            </div>
          </section>
          <section>
            <h2>Which versions it fits</h2>
            <p className="mt-3">Any version not listed here is not confirmed.</p>
            {relevant.map((g) => (
              <div key={g.slug} className="mt-5 overflow-x-auto">
                <table className="w-full text-left">
                  <caption className="pb-2 text-left"><Link href={`/cars/${g.slug}/`} className="font-display text-2xl font-bold hover:underline">{carName(g)}</Link></caption>
                  <thead className="border-b-2 border-ink"><tr><th className="py-2 pr-4 font-semibold">Trim</th><th className="py-2 pr-4 font-semibold">Engine</th><th className="py-2 font-semibold">Result</th></tr></thead>
                  <tbody>
                    {fitTable(i, g).map((r) => (
                      <tr key={r.trim + r.engine} className="border-b border-line align-top">
                        <td className="py-2 pr-4">{g.trims.find((t) => t.slug === r.trim)!.name}</td>
                        <td className="py-2 pr-4">{g.engines.find((e) => e.slug === r.engine)!.name}</td>
                        <td className="py-2">{r.spans.map((s) => (
                          <span key={s.years[0]} className={`block ${{ fits: isWeak(i.confidence) ? "font-semibold text-part" : "font-semibold text-go", "does-not-fit": "text-stop", "not-confirmed": "text-soft" }[s.verdict]}`}>{yearRange(s.years)}: {fitLabel(s.verdict, i.confidence)}</span>
                        ))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </section>
        </div>
        <div className="min-w-0 space-y-14">
          <section>
            <h2>How sure are we?</h2>
            <p className="mt-4 text-xl"><ConfidenceMark level={i.confidence} /></p>
            <p className="mt-2">{CONFIDENCE_LABEL[i.confidence].meaning} {i.confidence_reason}</p>
          </section>
          <section>
            <h2>Details</h2>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {[...specs(i),
                ["Difficulty", i.difficulty ? categoryLabel(i.difficulty) : NC] as Row,
                ["Tools", i.tools?.join(", ") ?? NC] as Row,
                ["Warranty", i.concerns.warranty ?? NC] as Row,
                ["Emissions", i.concerns.emissions ?? NC] as Row,
                ["Street legal", i.concerns.street_legal ?? NC] as Row,
              ].map(([k, v]) => <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 py-2.5"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>)}
            </dl>
            {i.section === "mods" && i.product_url && <a href={i.product_url} rel="nofollow noopener" className="btn mt-5">See it on the seller&apos;s site</a>}
          </section>
          {builds.length > 0 && (
            <section>
              <h2>Seen on</h2>
              <ul className="mt-4 space-y-2">{builds.map((b) => <li key={b.slug}><Link href={`/builds/${b.slug}/`} className="underline">{b.title}</Link></li>)}</ul>
            </section>
          )}
          <Sources title="Sources" sources={i.sources} reviewed={i.last_reviewed} />
        </div>
      </div>
    </article>
  );
}
