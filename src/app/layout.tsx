import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import Link from "next/link";
import { site } from "@/lib/site";
import "./globals.css";

const body = Barlow({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-body" });
const head = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-head" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${head.variable}`}>
      {process.env.NEXT_PUBLIC_PREVIEW && <head><meta name="robots" content="noindex" /></head>}
      <body className="flex min-h-dvh flex-col font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:p-3">Skip to content</a>
        <header className="bg-[#15191c] text-white">
          <div className="wrap flex min-h-14 flex-wrap items-center justify-between gap-x-6">
            <Link href="/" className="font-display text-2xl font-bold">{site.name}</Link>
            <nav aria-label="Main" className="-mx-3 flex flex-wrap">
              <Link href="/#cars" className="px-3 py-3 hover:underline">Cars</Link>
              <Link href="/mods/" className="px-3 py-3 hover:underline">Mods</Link>
              <Link href="/wheels-tires/" className="px-3 py-3 hover:underline">Wheels &amp; tires</Link>
              <Link href="/swaps/" className="px-3 py-3 hover:underline">Swaps</Link>
              <Link href="/builds/" className="px-3 py-3 hover:underline">Builds</Link>
              <Link href="/my-build/" className="px-3 py-3 hover:underline">My build</Link>
              <Link href="/about/" className="px-3 py-3 hover:underline">About</Link>
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="mt-20 border-t border-line">
          <div className="wrap space-y-2 py-8 text-sm text-soft">
            <p>{site.name} is independent. It is not affiliated with, or approved by, any car or parts maker. Brand names are used only to say what fits what.</p>
            <p>Always check fitment with the seller before you buy. <Link href="/about/" className="underline">How we rate parts</Link></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
