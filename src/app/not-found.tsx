import Link from "next/link";
export default function NotFound() {
  return <div className="wrap py-20"><h1 className="text-6xl">Page not found</h1><p className="mt-4"><Link href="/" className="underline">Go to the car picker</Link></p></div>;
}
