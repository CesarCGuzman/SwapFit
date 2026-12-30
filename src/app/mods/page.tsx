import type { Metadata } from "next";
import { Browse } from "@/components/browse";
import { getGenerations, getItemsIn } from "@/lib/data";
import { forList, forPicker } from "@/lib/slim";

export const metadata: Metadata = { title: "Mods by car", description: "Performance and appearance parts, filtered to your car, with a source for every fitment claim.", alternates: { canonical: "/mods/" } };

export default async function Mods() {
  return (
    <>
      <div className="wrap py-10"><h1 className="text-5xl sm:text-7xl">Mods</h1>
        <p className="mt-4 max-w-prose text-lg">Parts you can buy new. Pick your car to see what is confirmed to fit it.</p></div>
      <Browse items={(await getItemsIn("mods")).map(forList)} cars={(await getGenerations()).map(forPicker)} noun="part" />
    </>
  );
}
