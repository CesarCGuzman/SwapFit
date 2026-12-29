"use client";
import { configurations, type Selection } from "@/lib/fitment";
import type { Generation } from "@/lib/schema";
import { saveMyCar } from "./my-car";

/** Year, trim and engine. Only offers combinations that were really sold. */
export function VersionPicker({ g, sel }: { g: Generation; sel: Selection }) {
  const all = configurations(g);
  const options = (key: "year" | "trim" | "engine") => {
    const rest = all.filter((c) => (["year", "trim", "engine"] as const).every((k) => k === key || sel[k] === undefined || c[k] === sel[k]));
    return [...new Set(rest.map((c) => c[key]))];
  };
  const set = (key: keyof Selection, value: string) =>
    saveMyCar({ ...sel, car: g.slug, [key]: value === "" ? undefined : key === "year" ? Number(value) : value });
  const name = { trim: (s: string) => g.trims.find((t) => t.slug === s)!.name, engine: (s: string) => g.engines.find((e) => e.slug === s)!.name };

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <label>Year
        <select className="field" value={sel.year ?? ""} onChange={(e) => set("year", e.target.value)}>
          <option value="">Any year</option>
          {(options("year") as number[]).sort((a, b) => b - a).map((y) => <option key={y}>{y}</option>)}
        </select>
      </label>
      <label>Trim
        <select className="field" value={sel.trim ?? ""} onChange={(e) => set("trim", e.target.value)}>
          <option value="">Any trim</option>
          {(options("trim") as string[]).map((t) => <option key={t} value={t}>{name.trim(t)}</option>)}
        </select>
      </label>
      <label>Engine
        <select className="field" value={sel.engine ?? ""} onChange={(e) => set("engine", e.target.value)}>
          <option value="">Any engine</option>
          {(options("engine") as string[]).map((t) => <option key={t} value={t}>{name.engine(t)}</option>)}
        </select>
      </label>
    </div>
  );
}

/** Drops saved values that no longer exist, for example after a content change. */
export function validSelection(g: Generation, s: Selection | null): Selection {
  const pick: Selection = { year: s?.year, trim: s?.trim, engine: s?.engine };
  const ok = configurations(g).some((c) => (["year", "trim", "engine"] as const).every((k) => pick[k] === undefined || c[k] === pick[k]));
  return ok ? pick : {};
}
