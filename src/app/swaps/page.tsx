import type { Metadata } from "next";
import { Browse } from "@/components/browse";
import { getGenerations, getItemsIn } from "@/lib/data";
import { forList, forPicker } from "@/lib/slim";

export const metadata: Metadata = { title: "Swaps by car", description: "Parts and engines from other cars that go into yours, what else each swap needs, and the source behind it.", alternates: { canonical: "/swaps/" } };

export default async function Swaps() {
  return (
    <>
      <div className="wrap py-10"><h1 className="text-5xl sm:text-7xl">Swaps</h1>
        <p className="mt-4 max-w-prose text-lg">Parts and engines that came from another car. Each one lists where it comes from and what else you need to make it work.</p>
        <p className="mt-3 max-w-prose">Two parts that look alike can still differ inside. Match part numbers before you buy used, and have a qualified shop check any brake, steering, suspension or airbag work.</p></div>
      <Browse items={(await getItemsIn("swaps")).map(forList)} cars={(await getGenerations()).map(forPicker)} noun="swap" />
    </>
  );
}
