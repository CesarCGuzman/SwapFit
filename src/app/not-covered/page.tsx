import type { Metadata } from "next";
import { Suspense } from "react";
import { NotCovered } from "@/components/not-covered";
import { toCovered } from "@/lib/covered";
import { getGenerations, getItems } from "@/lib/data";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Car not covered yet", robots: { index: false } };

export default async function Page() {
  const universal = (await getItems()).filter((i) => i.universal).map((i) => ({ slug: i.slug, title: i.title }));
  return <div className="wrap py-14"><Suspense><NotCovered covered={toCovered(await getGenerations())} universal={universal} endpoint={site.request_endpoint} /></Suspense></div>;
}
