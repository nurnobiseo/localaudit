import type { Metadata } from "next";
import Link from "next/link";
import IconRail from "../components/IconRail";
import MobileNav from "../components/MobileNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "LocalAudit — Real Local SEO Audit for Any Business Website",
  description:
    "Paste any local business website link and get a real local-SEO audit: score, LocalBusiness schema, NAP, maps, reviews and technical checks. Free forever, no paid APIs.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-pagePurple text-ink antialiased">
        {/* App shell: large rounded pastel-gradient container on a muted purple page */}
        <div className="app-shell mx-auto my-3 min-h-[calc(100vh-24px)] max-w-[1400px] rounded-[24px] shadow-[0_24px_60px_rgba(50,35,90,0.35)] sm:my-4 md:my-6 md:min-h-[calc(100vh-48px)]">
          <div className="flex items-start gap-4 p-3 md:gap-5 md:p-5">
            <IconRail />
            <div className="min-w-0 flex-1">
              <header className="relative flex items-center gap-3 px-1 py-2">
                <Link href="/" className="flex items-baseline gap-2">
                  <span className="inline-block h-3 w-3 rounded-full bg-coral" aria-hidden />
                  <span className="font-display text-lg font-bold tracking-tight text-ink">
                    LocalAudit
                  </span>
                </Link>
                <span className="hidden text-xs text-muted lg:inline">
                  Local SEO audit for any business website
                </span>
                <div className="ml-auto hidden items-center gap-2 md:flex">
                  <Link
                    href="/login"
                    className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-ink shadow-sm hover:bg-card"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/audit"
                    className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-black"
                  >
                    Run audit
                  </Link>
                </div>
                <MobileNav />
              </header>

              <main className="min-w-0 px-1 pb-6 pt-2 md:px-2">{children}</main>

              <footer className="border-t border-ink/10 px-1 py-4 text-xs text-muted md:px-2">
                <strong className="text-ink">LocalAudit</strong> — real local-SEO audits for any
                business website. Free to use, no card, no trial. No DataForSEO, Ahrefs, SEMrush or
                SerpApi data is used anywhere. Checks read the live page and say plainly what they
                found — and what they could not determine.
              </footer>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
