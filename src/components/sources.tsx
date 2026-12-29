import type { Source } from "@/lib/schema";
import { SOURCE_LABEL, longDate } from "@/lib/labels";

export function Sources({ title, sources, reviewed }: { title: string; sources: Source[]; reviewed: string }) {
  return (
    <section>
      <h2>{title}</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {sources.map((s, i) => (
          <li key={i} className="py-3">
            <p className="font-semibold">{s.url ? <a href={s.url} rel="nofollow noopener" className="underline">{s.title}</a> : s.title}</p>
            <p className="text-sm text-soft">{SOURCE_LABEL[s.type]}, checked {longDate(s.checked)}{s.stance === "disputes" && ". Disagrees"}</p>
            <p className="mt-1">{s.summary}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-soft">Last reviewed {longDate(reviewed)}</p>
    </section>
  );
}
