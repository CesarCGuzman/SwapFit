import { asset } from "@/lib/base-path";
import Link from "next/link";
import { categoryLabel } from "@/lib/labels";
import type { Build, Generation } from "@/lib/schema";

export const buildCar = (b: Build, g: Generation) => `${b.year} ${g.make} ${g.model} ${g.trims.find((t) => t.slug === b.trim)!.name}`;

export function BuildList({ builds, cars }: { builds: Build[]; cars: Generation[] }) {
  return (
    <ul className="mt-5 divide-y divide-line border-y border-line">
      {builds.map((b) => {
        const photo = b.photos[0];
        return (
          <li key={b.slug} className="grid gap-x-8 gap-y-4 py-6 md:grid-cols-[22rem_1fr]">
            {photo && <img src={asset(photo.file.replace(".webp", "-sm.webp"))} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" className="aspect-[3/2] w-full object-cover" />}
            <div className={photo ? "" : "md:col-span-2"}>
              <h3 className="text-3xl!"><Link href={`/builds/${b.slug}/`} className="hover:underline">{b.title}</Link></h3>
              <p className="mt-1 text-soft">{buildCar(b, cars.find((g) => g.slug === b.generation)!)}</p>
              <p className="mt-2 max-w-prose">{b.summary}</p>
              <ul className="mt-3">{b.parts.map((p) => <li key={p.name}>{categoryLabel(p.category)}: {p.name}</li>)}</ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
