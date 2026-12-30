"use client";
import { asset } from "@/lib/base-path";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { modelChoices, type Covered } from "@/lib/picker";
import { saveMyCar } from "./my-car";

type MakeFile = { years: Record<string, string[]> };

export function CarPicker({ covered, lastYear }: { covered: Covered[]; lastYear: number }) {
  const router = useRouter();
  const [listedMakes, setListedMakes] = useState<{ name: string; slug: string }[]>([]);
  const [year, setYear] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [files, setFiles] = useState<Record<string, MakeFile>>({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(asset("/data/vehicles/index.json"))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setListedMakes, () => setFailed(true));
  }, []);

  const file = listedMakes.find((m) => m.name === make)?.slug;
  useEffect(() => {
    if (!file || files[file]) return;
    fetch(asset(`/data/vehicles/${file}.json`))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setFiles((f) => ({ ...f, [file]: d })), () => setFailed(true));
  }, [file, files]);

  const makes = useMemo(
    () => [...new Set([...listedMakes.map((m) => m.name), ...covered.map((c) => c.make)])].sort((a, b) => a.localeCompare(b)),
    [listedMakes, covered],
  );
  const loading = Boolean(file && !files[file] && !failed);
  const models = year && make && !loading ? modelChoices(make, Number(year), (file && files[file]?.years[year]) || [], covered) : [];
  const choice = models.find((m) => m.label === model);

  function go(e: React.FormEvent) {
    e.preventDefault();
    if (!choice) return;
    if (choice.car) {
      saveMyCar({ car: choice.car, year: Number(year) });
      router.push(`/cars/${choice.car}/`);
    } else router.push(`/not-covered/?${new URLSearchParams({ year, make, model })}`);
  }

  return (
    <form onSubmit={go} className="grid gap-3 sm:grid-cols-[7rem_1fr_1fr_auto] sm:items-end">
      <label>
        Year
        <select className="field" value={year} onChange={(e) => { setYear(e.target.value); setModel(""); }}>
          <option value="">Choose</option>
          {Array.from({ length: lastYear - 1980 }, (_, i) => lastYear - i).map((y) => <option key={y}>{y}</option>)}
        </select>
      </label>
      <label>
        Make
        <select className="field" value={make} disabled={!year} onChange={(e) => { setMake(e.target.value); setModel(""); }}>
          <option value="">Choose</option>
          {makes.map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <label>
        Model
        <select className="field" value={model} disabled={!models.length} onChange={(e) => setModel(e.target.value)}>
          <option value="">{loading ? "Loading" : make && year && !models.length ? "None listed" : "Choose"}</option>
          {models.map((m) => <option key={m.label} value={m.label}>{m.label}{m.car ? " (covered)" : ""}</option>)}
        </select>
      </label>
      <button className="btn" disabled={!choice}>Show my car</button>
      {failed && <p role="alert" className="sm:col-span-4">The full car list did not load. You can still pick the cars we cover, or reload the page.</p>}
    </form>
  );
}
