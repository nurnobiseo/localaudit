import Link from "next/link";
import { PageHead } from "../../components/ui";

const INCLUDED = [
  "Unlimited local SEO audits — every business website, as often as you like",
  "22 checks per audit: Basics, Local signals, Trust and Technical",
  "LocalBusiness schema detection with the exact type found",
  "NAP check — name, address and phone as found on the page",
  "Google Maps, reviews wording, social profiles and opening hours",
  "Fix-first list with plain-language advice for every failed check",
  "CSV export of every check, and audit history in your browser",
  "Optional free account — saves audits to your account, no card needed",
];

export default function PricingPage() {
  return (
    <div>
      <PageHead
        title="Pricing — free forever"
        sub="LocalAudit costs nothing. No card, no trial, no paid plans — the whole audit is free."
        crumb="Pricing"
      />

      <div className="max-w-xl overflow-hidden rounded-[20px] bg-card shadow-sm">
        <div className="border-b border-line/70 px-4 py-4">
          <p className="font-display text-lg font-bold text-ink">Free</p>
          <p className="text-[13px] text-muted">$0 — forever. No card. No trial. No paid tier exists.</p>
        </div>
        <ul className="space-y-2 px-4 py-4 text-[13px] leading-relaxed">
          {INCLUDED.map((item) => (
            <li key={item} className="flex gap-2">
              <span aria-hidden className="font-bold text-coralDark">
                ✓
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <div className="border-t border-line/70 px-4 py-4">
          <Link
            href="/audit"
            className="inline-block rounded-full bg-ink px-5 py-2.5 font-semibold text-white hover:bg-black"
          >
            Run a free audit →
          </Link>
          <p className="mt-3 text-xs text-muted">
            No account needed. Create a free account only if you want your audits saved to an
            account as well as this browser.
          </p>
        </div>
      </div>

      <p className="mt-6 max-w-xl text-[13px] leading-relaxed text-muted">
        There is no paid plan and no usage limit. The audit reads the live page you paste — no paid
        keyword, rank or citation API is used anywhere, so there is nothing to charge for.
      </p>
    </div>
  );
}
