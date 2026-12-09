import Link from "next/link";
import type { AuditCheck, CheckGroup } from "../lib/audit";
import { groupScore } from "../lib/audit";

/* Shared presentational pieces — flowtask reference look:
   white pill labels, coral count badges, soft pills, black pill buttons. */

export function PageHead({
  title,
  sub,
  crumb,
}: {
  title: string;
  sub?: string;
  crumb?: string;
}) {
  return (
    <div className="mb-5">
      <p className="text-xs text-muted">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        {crumb && (
          <>
            <span className="mx-1.5">›</span>
            <span className="text-ink">{crumb}</span>
          </>
        )}
      </p>
      <h1 className="mt-2 break-words font-display text-2xl font-bold text-ink sm:text-3xl">
        {title}
      </h1>
      {sub && <p className="mt-1 max-w-3xl text-sm text-muted">{sub}</p>}
    </div>
  );
}

export function StatusBadge({ status }: { status: "pass" | "fail" | "unknown" }) {
  const cls =
    status === "pass"
      ? "bg-pillGreenBg text-pillGreenText"
      : status === "fail"
        ? "bg-pillRedBg text-pillRedText"
        : "bg-pillGrayBg text-pillGrayText";
  const word = status === "pass" ? "Pass" : status === "fail" ? "Fail" : "Unknown";
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}
    >
      {word}
    </span>
  );
}

export function GradeBadge({ grade }: { grade: string }) {
  const cls =
    grade === "A" || grade === "B"
      ? "bg-pillGreenBg text-pillGreenText"
      : grade === "C"
        ? "bg-yellow-100 text-yellow-800"
        : "bg-pillRedBg text-pillRedText";
  return (
    <span className={`inline-block rounded-full px-3 py-1 font-display text-sm font-bold ${cls}`}>
      Grade {grade}
    </span>
  );
}

/** Big score in a soft card with a pill grade badge. */
export function ScoreBox({ score, grade, gradeLabel }: { score: number; grade: string; gradeLabel: string }) {
  const barPct = Math.max(2, Math.min(100, score));
  const barColor = score >= 75 ? "#1e7a34" : score >= 60 ? "#ca8a04" : "#ff6b4a";
  return (
    <div className="rounded-[20px] bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-5xl font-bold text-ink tnum">{score}</span>
          <span className="text-sm text-muted">/ 100</span>
        </div>
        <GradeBadge grade={grade} />
        <p className="text-[13px] text-muted">{gradeLabel}</p>
      </div>
      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-black/10">
        <span
          className="block h-2 rounded-full"
          style={{ width: `${barPct}%`, backgroundColor: barColor }}
        />
      </div>
      <p className="mt-3 text-xs text-muted">
        100 means every local check passed — title, schema, NAP, maps, reviews and the technical
        basics, all in the right shape.
      </p>
    </div>
  );
}

export function GroupScoreBar({ group, checks }: { group: CheckGroup; checks: AuditCheck[] }) {
  const { earned, max } = groupScore(checks, group);
  const pct = max > 0 ? Math.round((earned / max) * 100) : 0;
  return (
    <span className="tnum text-[13px] font-semibold text-ink">
      {earned}/{max} · {pct}%
    </span>
  );
}

/** White pill label + coral count badge, like the reference's "To do 3". */
export function GroupLabel({ label, count }: { label: string; count: number }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 font-display text-[15px] font-bold text-ink shadow-sm">
      {label}
      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1.5 text-[11px] font-bold text-white tnum">
        {count}
      </span>
    </span>
  );
}

/** The honest-data notice shown wherever audit results appear. */
export function DataNote({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-[20px] border border-amber-300/70 bg-amber-50 px-4 py-3 text-[13px] leading-relaxed shadow-sm">
      <strong className="text-ink">About this audit — read first.</strong>{" "}
      Every check reads the live homepage of the link you pasted — nothing is guessed, and no paid
      keyword or rank API is used. "Opening hours" and "reviews" mean the words were found on the
      page; hours and ratings are never claimed as verified. This audit does not check Google
      Business Profile, rankings, or citations — only what the website itself shows.
      {!compact && (
        <>
          {" "}A check that could not be determined is marked Unknown with 0 points, never filled
          in with a guess.
        </>
      )}
    </div>
  );
}

export function AuditForm({
  initialUrl = "",
  initialName = "",
  initialCity = "",
  initialService = "",
}: {
  initialUrl?: string;
  initialName?: string;
  initialCity?: string;
  initialService?: string;
}) {
  return (
    <form action="/audit" method="get" className="rounded-[20px] bg-card p-4 shadow-sm md:p-5">
      <div className="flex flex-col gap-3">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
            Website link
          </span>
          <input
            name="url"
            type="text"
            defaultValue={initialUrl}
            placeholder="https://example.com"
            required
            autoComplete="off"
            className="mt-1 w-full rounded-full border border-line bg-white px-4 py-2.5"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Business name (optional)
            </span>
            <input
              name="name"
              type="text"
              defaultValue={initialName}
              placeholder="e.g. Main Street Dental"
              autoComplete="off"
              className="mt-1 w-full rounded-full border border-line bg-white px-4 py-2.5"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              City (optional)
            </span>
            <input
              name="city"
              type="text"
              defaultValue={initialCity}
              placeholder="e.g. Austin"
              autoComplete="off"
              className="mt-1 w-full rounded-full border border-line bg-white px-4 py-2.5"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Service (optional)
            </span>
            <input
              name="service"
              type="text"
              defaultValue={initialService}
              placeholder="e.g. plumber"
              autoComplete="off"
              className="mt-1 w-full rounded-full border border-line bg-white px-4 py-2.5"
            />
          </label>
        </div>
        <button
          type="submit"
          className="w-full rounded-full bg-ink px-5 py-3 font-semibold text-white hover:bg-black md:w-auto"
        >
          Run the free audit →
        </button>
      </div>
      <p className="mt-3 text-xs text-muted">
        Free, no login needed. The audit fetches the live page and checks it on the spot — nothing
        is stored unless you save it.
      </p>
    </form>
  );
}
