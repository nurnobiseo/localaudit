"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

function MagnifierIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <line x1="16.5" y1="16.5" x2="21" y2="21" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  );
}

function TagIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41 11 3H4v7l9.59 9.59a2 2 0 0 0 2.82 0l4.18-4.18a2 2 0 0 0 0-2.82z" />
      <circle cx="7.5" cy="7.5" r="1" fill="currentColor" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
    </svg>
  );
}

const LINKS = [
  { href: "/audit", label: "Free audit", icon: <MagnifierIcon /> },
  { href: "/history", label: "Audit history", icon: <HistoryIcon /> },
  { href: "/pricing", label: "Pricing — Free", icon: <TagIcon /> },
  { href: "/login", label: "Log in", icon: <UserIcon /> },
];

/** Left icon rail (flowtask reference): narrow peach panel with circular
 *  white icon buttons; the active route is a coral-filled circle.
 *  Desktop only — on mobile the hamburger menu takes over. */
export default function IconRail() {
  const pathname = usePathname();
  return (
    <aside className="sticky top-4 hidden w-[76px] shrink-0 flex-col items-center gap-3 rounded-[20px] bg-rail px-2 py-4 md:flex">
      <Link
        href="/"
        aria-label="LocalAudit home"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-white font-display text-sm font-bold text-ink shadow-sm"
      >
        LA
      </Link>
      <div className="mt-1 flex flex-col items-center gap-3">
        {LINKS.map((l) => {
          const active = pathname === l.href || (l.href === "/audit" && pathname === "/");
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-label={l.label}
              title={l.label}
              className={`flex h-11 w-11 items-center justify-center rounded-full shadow-sm transition-colors ${
                active ? "bg-coral text-white" : "bg-white text-ink hover:bg-white/80"
              }`}
            >
              {l.icon}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
