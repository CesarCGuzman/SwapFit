"use client";
import Link from "next/link";
import { useState } from "react";
import { categoryLabel, carName, longDate, usd } from "@/lib/labels";
import { buildText, parseBuilds, reviewBuild, withPart, type PartStatus, type SavedBuilds } from "@/lib/my-build";
import type { Generation } from "@/lib/schema";
import type { PlanItem } from "@/lib/slim";
import type { Selection } from "@/lib/fitment";
import { browserStore } from "./browser-store";
import { ConfidenceMark, FitMark } from "./marks";
import { saveMyCar, useMyCar } from "./my-car";
import { VersionPicker, validSelection } from "./version-picker";
import { keepTogether } from "@/components/title";

const store = browserStore<SavedBuilds>("my-builds", parseBuilds);
const setPart = (car: string, part: string, status: PartStatus | null) => store.save(withPart(store.get(), car, part, status));

export function AddToBuild({ item, g, sel }: { item: { slug: string }; g: Generation; sel: Selection }) {
  const added = store.use()?.[g.slug]?.[item.slug];
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
      {added
        ? <><Link href="/my-build/" className="btn">See my build</Link><button className="min-h-11 cursor-pointer underline" onClick={() => setPart(g.slug, item.slug, null)}>Remove it</button></>
        : <button className="btn" onClick={() => { saveMyCar({ ...sel, car: g.slug }); setPart(g.slug, item.slug, "plan"); }}>Add to my {g.model} build</button>}
    </div>
  );
}

export function MyBuild({ items, cars }: { items: PlanItem[]; cars: Generation[] }) {
  const mine = useMyCar();
  const builds = store.use();
  const [copied, setCopied] = useState("");
  const g = cars.find((c) => c.slug === mine?.car);
  const sel = g ? validSelection(g, mine) : {};
  const r = g ? reviewBuild(builds?.[g.slug] ?? {}, items, g, sel) : null;
  const count = (c: Generation) => Object.keys(builds?.[c.slug] ?? {}).length;
  const stops = r?.parts.filter((p) => p.alerts.some((a) => a.level === "stop")).length ?? 0;
  const name = g ? [sel.year ?? carName(g).split(" ")[0], g.make, g.model, g.trims.find((t) => t.slug === sel.trim)?.name].filter(Boolean).join(" ") : "";

  async function copy() {
    if (!r) return;
    try { await navigator.clipboard.writeText(buildText(name, r)); setCopied("Copied. Paste it anywhere."); }
    catch { setCopied("Your browser blocked copying."); }
  }

  return (
    <>
      <section aria-label="Car and version" className="border-y border-line bg-panel">
        <div className="wrap space-y-3 py-6">
          <label className="block">Your car
            <select className="field" value={g?.slug ?? ""} onChange={(e) => { setCopied(""); saveMyCar({ car: e.target.value }); }}>
              <option value="" disabled>Choose</option>
              {cars.map((c) => <option key={c.slug} value={c.slug}>{carName(c)}{count(c) ? ` (${count(c)} saved)` : ""}</option>)}
            </select>
          </label>
          {g && <VersionPicker g={g} sel={sel} />}
        </div>
      </section>
      {!r || !g ? <p className="wrap mt-8">Choose your car to start.</p> : !r.parts.length ? (
        <div className="wrap mt-8">
          <h2>No parts yet</h2>
          <p className="mt-3 max-w-prose">Open a part and choose &quot;Add to my {g.model} build&quot;. We will check your parts against your car and each other.</p>
          <p className="mt-5 flex flex-wrap gap-3"><Link className="btn" href="/mods/">Browse mods</Link><Link className="btn" href="/wheels-tires/">Browse wheels</Link><Link className="btn" href="/swaps/">Browse swaps</Link></p>
        </div>
      ) : (
        <div className="wrap mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-[1.6fr_1fr]">
          <section className="min-w-0" aria-labelledby="parts">
            <h2 id="parts">{r.parts.length} {r.parts.length === 1 ? "part" : "parts"}</h2>
            {stops > 0 && <p role="status" className="mt-3 font-semibold text-stop">{stops} {stops === 1 ? "part has a problem" : "parts have problems"}. Sort this out before you buy.</p>}
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {r.parts.map(({ item: i, status, fit, alerts }) => (
                <li key={i.slug} className="py-5">
                  <p className="text-soft">{categoryLabel(i.category)}</p>
                  <h3><Link href={`/parts/${i.slug}/`} className="hover:underline">{keepTogether(i.title)}</Link></h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1"><FitMark status={fit.status} confidence={i.confidence} /><ConfidenceMark level={i.confidence} /></div>
                  {alerts.map((a) => <p key={a.text} className={`mt-2 max-w-prose ${a.level === "stop" ? "font-semibold text-stop" : ""}`}>{a.text}</p>)}
                  {i.safety_critical && <p className="mt-2 font-semibold text-stop">Safety-critical. Have a qualified shop check the parts and the work.</p>}
                  {i.section === "mods" && i.price && <p className="mt-2">About {usd(i.price.usd)} at {i.price.seller}, checked {longDate(i.price.checked)}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-x-6">
                    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={status === "have"} onChange={(e) => setPart(g.slug, i.slug, e.target.checked ? "have" : "plan")} />I already have it</label>
                    <button className="min-h-11 cursor-pointer underline" aria-label={`Remove ${i.title}`} onClick={() => setPart(g.slug, i.slug, null)}>Remove</button>
                  </div>
                </li>
              ))}
            </ul>
            {r.missing.length > 0 && <p className="mt-4 text-soft">{r.missing.length === 1 ? "One part you saved is" : `${r.missing.length} parts you saved are`} no longer on the site. <button className="cursor-pointer underline" onClick={() => r.missing.forEach((m) => setPart(g.slug, m, null))}>Clear</button></p>}
          </section>
          <div className="min-w-0 space-y-12">
            <section>
              <h2>Still to buy</h2>
              <p className="mt-3 text-xl font-semibold">{r.cost.toBuy ? `About ${usd(r.cost.toBuy)}` : r.cost.noPrice ? "No prices listed" : "Nothing left"}</p>
              {r.cost.toBuy > 0 && r.cost.noPrice > 0 && <p className="mt-1">Plus {r.cost.noPrice} {r.cost.noPrice === 1 ? "part" : "parts"} with no price listed.</p>}
              {(r.cost.toBuy > 0 || r.cost.noPrice > 0) && <p className="mt-1 text-soft">Leaves out tax, shipping, labor and the extra parts below. Prices are from the day we checked them.</p>}
            </section>
            {r.needs.length > 0 && (
              <section>
                <h2>You also need</h2>
                <ul className="mt-4 space-y-3">{r.needs.map((n) => (
                  <li key={n.name}><span className="font-semibold">{n.item ? <Link className="underline" href={`/parts/${n.item}/`}>{n.name}</Link> : n.name}</span><br />{n.why}<br /><span className="text-soft">For: {n.for.join(", ")}</span></li>
                ))}</ul>
              </section>
            )}
            <section>
              <h2>Take it with you</h2>
              <p className="mt-3">Copies your parts and every warning as plain text, for a friend or a shop.</p>
              <button className="btn mt-4" onClick={copy}>Copy my build</button>
              <p role="status" className="mt-2">{copied}</p>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
