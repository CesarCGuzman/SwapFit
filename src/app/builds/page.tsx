import type { Metadata } from "next";
import { BuildList } from "@/components/build-list";
import { getBuilds, getGenerations } from "@/lib/data";

export const metadata: Metadata = { title: "Real builds", description: "Real cars and the parts their owners run, linked to our fitment pages.", alternates: { canonical: "/builds/" } };

export default async function Builds() {
  const [builds, cars] = await Promise.all([getBuilds(), getGenerations()]);
  return (
    <div className="wrap py-10">
      <h1 className="text-5xl sm:text-7xl">Builds</h1>
      <p className="mt-4 max-w-prose text-lg">Real cars and what their owners have on them, shown with the owner&apos;s permission.</p>
      <p className="mt-3 max-w-prose">A build shows what one person did. It does not prove the same parts are safe or legal on your car.</p>
      {builds.length ? <BuildList builds={builds} cars={cars} /> : <p className="mt-6 text-soft">Nothing here yet.</p>}
    </div>
  );
}
