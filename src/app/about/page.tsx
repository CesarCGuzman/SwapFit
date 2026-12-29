import type { Metadata } from "next";
import { ConfidenceMark } from "@/components/marks";
import { CONFIDENCE_LABEL } from "@/lib/labels";
import { CONFIDENCE } from "@/lib/schema";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "How we rate parts", description: "What our confidence ratings mean, and the limits of what we know.", alternates: { canonical: "/about/" } };

export default function About() {
  return (
    <div className="wrap max-w-3xl! space-y-12 py-14">
      <div><h1 className="text-5xl sm:text-7xl">How we rate parts</h1>
        <p className="mt-5 text-lg">Every part lists its sources and the date we checked them. If we could not confirm something, the page says &quot;Not confirmed&quot;.</p></div>
      <section><h2>Confidence ratings</h2>
        <dl className="mt-4 divide-y divide-line border-y border-line">
          {CONFIDENCE.map((c) => <div key={c} className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr]"><dt><ConfidenceMark level={c} /></dt><dd>{CONFIDENCE_LABEL[c].meaning}</dd></div>)}
        </dl></section>
      <section><h2>Safety-critical parts</h2>
        <p className="mt-3">Brakes, steering, suspension, drivetrain, wheels, tires, airbags and seat belts carry a warning. Without a car maker or manufacturer source, they are never rated above &quot;Reported&quot;, however many owners say it worked.</p></section>
      <section><h2>Not affiliated</h2>
        <p className="mt-3">{site.name} is independent and is not affiliated with any car or parts maker. The information here is general. Check with the seller or a qualified shop before you buy or install anything.</p></section>
      <section><h2>Links to stores</h2>
        <p className="mt-3">We do not earn anything from store links today. If that changes, this page will say so and paid links will be marked.</p></section>
      <section><h2>Your privacy</h2>
        <p className="mt-3">Your car choice and your build are saved in your own browser and never sent to us. We have no accounts and no tracking.</p></section>
    </div>
  );
}
