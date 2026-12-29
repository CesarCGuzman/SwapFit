"use client";
import { useState } from "react";
import { carName, yearRange } from "@/lib/labels";
import type { Generation } from "@/lib/schema";
import { BIG_CHANGE_PCT, compareTires, compareWheels, diameterIn, loadLb, parseTire, revsPerMile, sidewallIn } from "@/lib/tire-math";
import { useMyCar } from "./my-car";

type Side = { size: string; load: string; width: string; offset: string };
const EMPTY: Side = { size: "", load: "", width: "", offset: "" };
const num = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s)) ? null : Number(s));
/** So the change column matches the rounded numbers beside it. */
const round1 = (n: number) => Math.round(n * 10) / 10;
const signed = (n: number, digits: number, unit: string) => {
  const r = Number(n.toFixed(digits));
  return r === 0 ? "No change" : `${r > 0 ? "+" : "−"}${Math.abs(r).toFixed(digits)}${unit}`;
};

function Fields({ name, v, set, example }: { name: string; v: Side; set: (v: Side) => void; example: string }) {
  const bad = v.size.trim() !== "" && !parseTire(v.size);
  const id = name.replace(" ", "-").toLowerCase();
  const field = (key: keyof Side, label: string, hint: string) => (
    <label>{label}
      <input className="field" inputMode={key === "size" ? "text" : "decimal"} autoComplete="off" value={v[key]} placeholder={hint}
        aria-invalid={key === "size" ? bad : undefined} aria-describedby={key === "size" && bad ? `${id}-error` : undefined}
        onChange={(e) => set({ ...v, [key]: e.target.value })} />
    </label>
  );
  return (
    <fieldset>
      <legend className="font-display text-2xl font-bold">{name}</legend>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {field("size", "Tire size", example)}
        {field("load", "Load index", "Optional")}
        {field("width", "Wheel width (in)", "Optional")}
        {field("offset", "Wheel offset (mm)", "Optional")}
      </div>
      {bad && <p id={`${id}-error`} className="mt-2 text-stop">Write the size as it appears on the sidewall, like {example}.</p>}
    </fieldset>
  );
}

export function TireCalculator({ cars }: { cars: Generation[] }) {
  const mine = useMyCar();
  const [now, setNow] = useState(EMPTY);
  const [next, setNext] = useState(EMPTY);
  const car = cars.find((c) => c.slug === mine?.car);
  const factory = (car?.factory_tires ?? []).filter((f) =>
    (!mine?.year || (mine.year >= f.years[0] && mine.year <= f.years[1])) && (!mine?.trim || f.trims.includes(mine.trim)));

  const a = parseTire(now.size), b = parseTire(next.size);
  const change = a && b ? compareTires(a, b) : null;
  const [la, lb] = [num(now.load), num(next.load)];
  const [wa, wb, oa, ob] = [num(now.width), num(next.width), num(now.offset), num(next.offset)];
  const edges = wa && wb && oa !== null && ob !== null ? compareWheels({ widthIn: wa, offsetMm: oa }, { widthIn: wb, offsetMm: ob }) : null;

  const rows: [string, string, string, string][] = a && b && change ? [
    ["Overall diameter", `${diameterIn(a).toFixed(1)} in`, `${diameterIn(b).toFixed(1)} in`, signed(change.diameterPct, 1, "%")],
    ["Tire width", `${a.width} mm`, `${b.width} mm`, signed(change.widthMm, 0, " mm")],
    ["Sidewall height", `${sidewallIn(a).toFixed(1)} in`, `${sidewallIn(b).toFixed(1)} in`, signed(round1(sidewallIn(b)) - round1(sidewallIn(a)), 1, " in")],
    ["Turns per mile", revsPerMile(a).toFixed(0), revsPerMile(b).toFixed(0), signed(revsPerMile(b) - revsPerMile(a), 0, "")],
  ] : [];
  const [pa, pb] = [la === null ? null : loadLb(la), lb === null ? null : loadLb(lb)];
  if (rows.length && pa && pb) rows.push(["Load per tire", `${pa.toLocaleString("en-US")} lb`, `${pb.toLocaleString("en-US")} lb`, signed(pb - pa, 0, " lb")]);

  return (
    <section aria-labelledby="calculator" id="tire-calculator" className="wrap mt-14 scroll-mt-6">
      <h2 id="calculator">Tire size calculator</h2>
      <p className="mt-3 max-w-prose">Compare two sizes before you shop. This is arithmetic only. It cannot tell you whether a wheel or tire clears your brakes, suspension or fenders.</p>
      {car && (
        <div className="mt-4">
          {factory.length ? (
            <label>Factory size for your {carName(car)}
              <select className="field sm:max-w-lg" value="" onChange={(e) => {
                const f = factory[Number(e.target.value)];
                setNow({ ...now, size: f.size, load: f.load_index?.toString() ?? "" });
              }}>
                <option value="" disabled>Choose one to fill in</option>
                {factory.map((f, i) => <option key={i} value={i}>{f.size}{f.axle ? ` ${f.axle}` : ""}, {yearRange(f.years)} {f.trims.map((t) => car.trims.find((x) => x.slug === t)!.name).join(", ")}</option>)}
              </select>
            </label>
          ) : <p className="text-soft">We have not confirmed the factory tire size for this version. It is on the sticker in the driver&apos;s door.</p>}
        </div>
      )}
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <Fields name="Current setup" v={now} set={setNow} example="205/55R16" />
        <Fields name="New setup" v={next} set={setNext} example="225/45R17" />
      </div>
      <div role="status" className="mt-8">
        {!change ? <p className="text-soft">Enter both tire sizes to compare them.</p> : (
          <>
            <table className="w-full text-left">
              <caption className="sr-only">Current and new setup compared</caption>
              <thead className="border-b-2 border-ink"><tr>{["", "Current", "New", "Change"].map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h || <span className="sr-only">Measurement</span>}</th>)}</tr></thead>
              <tbody>{rows.map(([k, x, y, z]) => (
                <tr key={k} className="border-b border-line tabular-nums"><th scope="row" className="py-2 pr-3 font-normal">{k}</th><td className="whitespace-nowrap py-2 pr-3">{x}</td><td className="whitespace-nowrap py-2 pr-3">{y}</td><td className="whitespace-nowrap py-2 font-semibold">{z}</td></tr>
              ))}</tbody>
            </table>
            <div className="mt-5 max-w-prose space-y-2">
              <p>When the speedometer reads 60 mph, you would really be going about {change.actualAt60.toFixed(1)} mph, if it was exact before.</p>
              <p>{Math.abs(change.heightIn) < 0.05 ? "Ride height stays about the same." : `The car sits about ${Math.abs(change.heightIn).toFixed(1)} in ${change.heightIn > 0 ? "higher" : "lower"}.`}</p>
              {edges && <p>The outer edge of the wheel moves {Math.abs(edges.out).toFixed(0)} mm {edges.out >= 0 ? "out toward" : "in from"} the fender. The inner edge moves {Math.abs(edges.in).toFixed(0)} mm {edges.in >= 0 ? "in toward" : "away from"} the suspension.</p>}
              {Math.abs(change.diameterPct) > BIG_CHANGE_PCT && <p className="font-semibold text-stop">The diameter changes by more than {BIG_CHANGE_PCT}%. Check clearance, and ask a tire shop how it affects your speedometer, ABS and all-wheel drive.</p>}
              {la !== null && lb !== null && lb < la && <p className="font-semibold text-stop">The new tire has a lower load index. Do not go below the rating on the sticker in the driver&apos;s door.</p>}
              {(la === null || lb === null) && <p>Add both load indexes to compare how much weight the tires can carry. The new tire must meet the rating on the sticker in the driver&apos;s door.</p>}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
