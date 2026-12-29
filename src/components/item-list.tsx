import Link from "next/link";
import type { FitResult } from "@/lib/fitment";
import { FIT_TYPE_LABEL, categoryLabel, usd } from "@/lib/labels";
import type { ListItem } from "@/lib/slim";
import { ConfidenceMark, FitMark } from "./marks";
import { keepTogether } from "@/components/title";

const ORDER = { fits: 0, some: 1, "not-confirmed": 2, "does-not-fit": 3 };
/** `fit` is for the visitor's car. Without a car, `cars` names what the part is for instead. */
export type Listed = { i: ListItem; fit?: FitResult; cars?: string[] };

export const byFit = (a: Listed, b: Listed) =>
  (a.fit ? ORDER[a.fit.status] : 0) - (b.fit ? ORDER[b.fit.status] : 0) || a.i.title.localeCompare(b.i.title);

export function ItemList({ list }: { list: Listed[] }) {
  return (
    <ul className="mt-4 divide-y divide-line border-y border-line empty:hidden">
      {list.map(({ i, fit, cars }) => (
        <li key={i.slug} className="grid gap-x-8 gap-y-3 py-5 md:grid-cols-[13rem_1fr_14rem]">
          {fit ? <FitMark status={fit.status} confidence={i.confidence} /> : <p>{i.universal ? "Any car" : cars?.map((c) => <span key={c} className="block">{c}</span>)}</p>}
          <div>
            <h3><Link href={`/parts/${i.slug}/`} className="hover:underline">{keepTogether(i.title)}</Link></h3>
            <p className="mt-1 text-soft">{categoryLabel(i.category)}{i.sample && " (sample data)"}</p>
            {i.section === "swaps" && <p className="mt-1">From: {i.donors.join(", ")}</p>}
            <p className="mt-2 max-w-prose">{i.summary}</p>
          </div>
          <div className="space-y-1.5">
            <p className="font-semibold">{FIT_TYPE_LABEL[i.fit_type]}</p>
            {i.required_parts?.map((p) => <p key={p.name}>Also needs: {p.name}</p>)}
            <p><ConfidenceMark level={i.confidence} /></p>
            {i.section === "mods" && i.price && <p>About {usd(i.price.usd)}</p>}
            {i.safety_critical && <p className="font-semibold text-stop">Safety-critical part</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
