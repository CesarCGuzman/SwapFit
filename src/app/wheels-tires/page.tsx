import type { Metadata } from "next";
import { Browse } from "@/components/browse";
import { TireCalculator } from "@/components/tire-calculator";
import { getGenerations, getItemsIn } from "@/lib/data";
import { forList, forPicker } from "@/lib/slim";

export const metadata: Metadata = { title: "Wheels, tires and tire size calculator", description: "Wheel and tire setups with sourced sizes, offsets and load ratings, plus a tire size calculator.", alternates: { canonical: "/wheels-tires/" } };

export default async function WheelsTires() {
  const cars = await getGenerations();
  return (
    <>
      <div className="wrap py-10"><h1 className="text-5xl sm:text-7xl">Wheels &amp; tires</h1>
        <p className="mt-4 max-w-prose text-lg">Setups with their sizes, offsets and load ratings. Anything we could not confirm says so. <a href="#tire-calculator" className="underline">Go to the tire size calculator</a></p></div>
      <Browse items={(await getItemsIn("wheels-tires")).map(forList)} cars={cars.map(forPicker)} noun="setup" />
      <TireCalculator cars={cars} />
    </>
  );
}
