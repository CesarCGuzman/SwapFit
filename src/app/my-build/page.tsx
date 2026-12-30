import type { Metadata } from "next";
import { MyBuild } from "@/components/my-build";
import { getGenerations, getItems } from "@/lib/data";
import { forPicker, forPlanner } from "@/lib/slim";

export const metadata: Metadata = { title: "My build", description: "Plan your parts and see what fits, what clashes and what else you need.", alternates: { canonical: "/my-build/" } };

export default async function MyBuildPage() {
  return (
    <>
      <div className="wrap py-10"><h1 className="text-5xl sm:text-7xl">My build</h1>
        <p className="mt-4 max-w-prose text-lg">Plan your parts and see what fits, what clashes and what else you need.</p>
        <p className="mt-3 max-w-prose">Your list is saved in this browser only. Clearing your browser data deletes it. We only catch clashes our sources mention, so check with the makers before you buy.</p></div>
      <MyBuild items={(await getItems()).map(forPlanner)} cars={(await getGenerations()).map(forPicker)} />
    </>
  );
}
