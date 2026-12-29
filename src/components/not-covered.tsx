"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { yearRange } from "@/lib/labels";
import { otherYears, type Covered } from "@/lib/picker";

type Props = { covered: Covered[]; universal: { slug: string; title: string }[]; endpoint: string | null };

export function NotCovered({ covered, universal, endpoint }: Props) {
  const q = useSearchParams();
  const [year, make, model] = ["year", "make", "model"].map((k) => (q.get(k) ?? "").slice(0, 60));
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const others = otherYears(make, model, covered);

  async function request() {
    if (!endpoint) return;
    setState("sending");
    try {
      // Sends the car and nothing else: no name, email or cookie.
      const r = await fetch(endpoint, { method: "POST", credentials: "omit", headers: { "content-type": "application/json" }, body: JSON.stringify({ year, make, model }) });
      setState(r.ok ? "sent" : "failed");
    } catch { setState("failed"); }
  }

  return (
    <>
      <h1 className="max-w-4xl text-5xl sm:text-7xl">We haven&apos;t covered {make ? `the ${year} ${make} ${model}` : "this car"} yet</h1>
      <p className="mt-5 max-w-prose text-lg">We would rather show you nothing than guess. Parts appear here once we have a real source saying they fit.</p>
      {others.map((o) => <p key={o.slug} className="mt-4">We do cover the <Link className="underline" href={`/cars/${o.slug}/`}>{yearRange(o.years)} {o.make} {o.model}</Link>. Parts may not carry over to other years.</p>)}
      {make && (
        <div className="mt-8" role="status">
          {state === "sent" ? <p className="font-semibold">Request counted. Thank you.</p> : (
            <button className="btn" onClick={request} disabled={!endpoint || state === "sending"}>Request this car</button>
          )}
          {!endpoint && <p className="mt-2 text-soft">Requests open when the site goes live.</p>}
          {state === "failed" && <p className="mt-2">That did not go through. Please try again.</p>}
        </div>
      )}
      {universal.length > 0 && (
        <section className="mt-14"><h2>Works on any car</h2>
          <ul className="mt-4 space-y-2">{universal.map((u) => <li key={u.slug}><Link className="underline" href={`/parts/${u.slug}/`}>{u.title}</Link></li>)}</ul></section>
      )}
      <p className="mt-10"><Link href="/" className="underline">Pick a different car</Link></p>
    </>
  );
}
