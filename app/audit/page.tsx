"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AuditForm, DataNote, GradeBadge, GroupLabel, GroupScoreBar, PageHead, ScoreBox, StatusBadge } from "../../components/ui";
import {
  checksToCsv,
  saveHistory,
  type AuditResult,
  type CheckGroup,
} from "../../lib/audit";
import { getCurrentUser, getSupabase, isSupabaseConfigured, saveAudit } from "../../lib/supabase";

const GROUPS: CheckGroup[] = ["Basics", "Local signals", "Trust", "Technical"];

function AuditInner() {
  const params = useSearchParams();
  const url = params.get("url") ?? "";
  const name = params.get("name") ?? "";
  const city = params.get("city") ?? "";
  const service = params.get("service") ?? "";
  const [result, setResult] = useState<AuditResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [savedNote, setSavedNote] = useState("");

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      setResult(null);
      setSavedNote("");
      try {
        const p = new URLSearchParams();
        p.set("url", url);
        if (name) p.set("name", name);
        if (city) p.set("city", city);
        if (service) p.set("service", service);
        const res = await fetch(`/api/audit?${p.toString()}`);
        const data = await res.json();
        if (cancelled) return;
        if (!data.ok) {
          setError(typeof data.error === "string" ? data.error : "The audit could not run.");
          return;
        }
        const r = data as AuditResult;
        setResult(r);
        saveHistory({
          url: r.finalUrl,
          businessName: r.businessName ?? "",
          city: r.city ?? "",
          service: r.service ?? "",
          score: r.score,
          grade: r.grade,
          at: r.fetchedAt,
        });
        // Best-effort: also save to the account, if logged in.
        if (isSupabaseConfigured) {
          getCurrentUser().then(async (user) => {
            if (!user || cancelled) return;
            const sb = getSupabase();
            if (!sb) return;
            const saved = await saveAudit(user.id, {
              url: r.finalUrl,
              businessName: r.businessName,
              city: r.city,
              service: r.service,
              score: r.score,
              grade: r.grade,
            });
            if (saved === "saved") setSavedNote("Saved to your account.");
          }).catch(() => { /* best-effort only */ });
        }
      } catch {
        if (!cancelled) setError("The audit request failed. Check the link and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url, name, city, service]);

  const csvHref = useMemo(() => {
    if (!result) return "#";
    const blob = new Blob([checksToCsv(result)], { type: "text/csv;charset=utf-8" });
    return URL.createObjectURL(blob);
  }, [result]);

  const failed = result ? result.checks.filter((c) => c.status === "fail") : [];

  return (
    <div>
      <PageHead
        title={url ? `Audit — ${url}` : "Free local SEO audit"}
        sub="The audit fetches the live homepage and checks it on the spot. Nothing is guessed and no paid API is used."
        crumb="Audit"
      />
      <AuditForm initialUrl={url} initialName={name} initialCity={city} initialService={service} />

      {!url && (
        <p className="mt-6 rounded-[20px] bg-card p-6 text-sm text-muted shadow-sm">
          Paste a business website link above to run the audit.
        </p>
      )}

      {loading && (
        <p className="mt-6 rounded-[20px] bg-card p-6 text-sm shadow-sm">
          Auditing the live page… fetching the homepage, schema, sitemap and robots.txt. This
          usually takes a few seconds.
        </p>
      )}

      {error && (
        <div className="mt-6 rounded-[20px] border border-red-300 bg-red-50 px-4 py-3 text-[13px] leading-relaxed shadow-sm">
          <strong className="text-ink">The audit could not run.</strong> {error}
        </div>
      )}

      {result && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
            <span>
              Audited:{" "}
              <a href={result.finalUrl} target="_blank" rel="noreferrer" className="break-all font-medium text-ink hover:underline">
                {result.finalUrl}
              </a>
            </span>
            {result.finalUrl !== result.url && <span>(redirected from {result.url})</span>}
            <span className="tnum">· HTTP {result.status} · TTFB {result.ttfbMs} ms · {result.sizeKb} KB · {new Date(result.fetchedAt).toLocaleString()}</span>
            {savedNote && <span>· {savedNote}</span>}
          </div>

          <div className="mt-4">
            <ScoreBox score={result.score} grade={result.grade} gradeLabel={result.gradeLabel} />
          </div>

          {/* NAP / schema / maps / social at a glance */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[20px] bg-card px-4 py-4 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">NAP — name · address · phone</div>
              <div className="mt-1 text-[13px] font-semibold text-ink">
                {result.summary.nap.name === null
                  ? `${result.summary.nap.address ? "Address ✓" : "Address ✗"} · ${result.summary.nap.phone ? "Phone ✓" : "Phone ✗"}`
                  : `${result.summary.nap.name ? "Name ✓" : "Name ✗"} · ${result.summary.nap.address ? "Address ✓" : "Address ✗"} · ${result.summary.nap.phone ? "Phone ✓" : "Phone ✗"}`}
              </div>
              <div className="mt-0.5 text-xs text-muted">Name, address and phone as found on the page.</div>
            </div>
            <div className="rounded-[20px] bg-card px-4 py-4 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">LocalBusiness schema</div>
              <div className="mt-1 text-[13px] font-semibold text-ink">
                {result.summary.schema.found ? `Found — ${result.summary.schema.type}` : "Not found"}
              </div>
              <div className="mt-0.5 text-xs text-muted">JSON-LD on the homepage.</div>
            </div>
            <div className="rounded-[20px] bg-card px-4 py-4 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">Google Maps</div>
              <div className="mt-1 text-[13px] font-semibold text-ink">
                {result.summary.maps ? "Link or embed found" : "No Maps link found"}
              </div>
              <div className="mt-0.5 text-xs text-muted">Maps link or embed on the page.</div>
            </div>
            <div className="rounded-[20px] bg-card px-4 py-4 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">Social profiles</div>
              <div className="mt-1 text-[13px] font-semibold text-ink">
                {result.summary.social.length > 0 ? result.summary.social.join(", ") : "None found"}
              </div>
              <div className="mt-0.5 text-xs text-muted">Linked from the homepage.</div>
            </div>
          </div>

          {/* Fix first */}
          {failed.length > 0 && (
            <section className="mt-8">
              <h2 className="font-display text-lg font-bold text-ink">Fix first — {failed.length} failed check{failed.length > 1 ? "s" : ""}</h2>
              <p className="mt-1 text-[13px] text-muted">Highest-value fixes first. Each one says exactly what to do.</p>
              <ol className="mt-3 space-y-2">
                {failed.map((c, i) => (
                  <li key={c.id} className="flex gap-3 rounded-[20px] bg-card px-4 py-4 shadow-sm">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coral font-display text-sm font-bold text-white">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-ink">
                        {c.label} <span className="font-normal text-muted">· {c.group} · worth {c.maxPoints} points</span>
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{c.advice}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {failed.length === 0 && (
            <p className="mt-8 rounded-[20px] border border-green-300 bg-green-50 px-4 py-3 text-[13px] font-semibold text-green-800 shadow-sm">
              Nothing failed — every check that could be determined passed.
            </p>
          )}

          {/* Group sections */}
          {GROUPS.map((g) => {
            const rows = result.checks.filter((c) => c.group === g);
            const passed = rows.filter((c) => c.status === "pass").length;
            return (
              <section key={g} className="mt-8">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <GroupLabel label={g} count={passed} />
                  <GroupScoreBar group={g} checks={result.checks} />
                </div>
                <div className="overflow-x-auto rounded-[20px] bg-card shadow-sm">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Check</th>
                        <th>Status</th>
                        <th className="num">Points</th>
                        <th>What was found</th>
                        <th>Advice</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((c) => (
                        <tr key={c.id}>
                          <td className="font-medium">{c.label}</td>
                          <td>
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="num tnum font-semibold">
                            {c.points} / {c.maxPoints}
                          </td>
                          <td className="max-w-[280px] break-words text-muted">{c.detail}</td>
                          <td className="max-w-[280px] break-words">{c.advice}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}

          {/* Page facts */}
          <section className="mt-8">
            <h2 className="font-display text-lg font-bold text-ink">Page facts</h2>
            <div className="mt-3 overflow-x-auto rounded-[20px] bg-card shadow-sm">
              <table className="data-table">
                <tbody>
                  <tr>
                    <td className="font-medium">Title</td>
                    <td className="break-words">{result.data.title ?? "—"}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Meta description</td>
                    <td className="break-words">{result.data.description ?? "—"}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">H1</td>
                    <td className="break-words">
                      {result.data.h1Count > 0 ? `${result.data.h1Count} H1${result.data.h1Count > 1 ? "s" : ""} — "${result.data.h1Text}"` : "No H1"}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-medium">Word count</td>
                    <td className="tnum">{result.data.wordCount.toLocaleString("en-US")} words in the visible text</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Images</td>
                    <td className="tnum">
                      {result.data.imageCount} images · {result.data.imagesMissingAlt} missing alt text
                    </td>
                  </tr>
                  <tr>
                    <td className="font-medium">Links</td>
                    <td className="tnum">
                      {result.data.internalLinks} internal · {result.data.externalLinks} external
                    </td>
                  </tr>
                  <tr>
                    <td className="font-medium">Canonical</td>
                    <td className="break-words">{result.data.canonical ?? "—"}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Robots meta</td>
                    <td className="break-words">{result.data.robots ?? "—"}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Viewport</td>
                    <td className="break-words">{result.data.viewport ?? "—"}</td>
                  </tr>
                  <tr>
                    <td className="font-medium">og:title / og:description</td>
                    <td className="break-words">
                      {result.data.ogTitle ?? "—"} {result.data.ogDescription ? `· ${result.data.ogDescription}` : ""}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-medium">Twitter card</td>
                    <td>{result.data.twitterCard ?? "—"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={csvHref}
              download={`localaudit-${result.score}-${result.finalUrl.replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/gi, "-")}.csv`}
              className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-ink shadow-sm hover:bg-card"
            >
              Export checks as CSV ↓
            </a>
            <GradeBadge grade={result.grade} />
            <span className="text-[13px] text-muted">
              Score {result.score}/100 · {result.checks.filter((c) => c.status === "pass").length} passed,{" "}
              {failed.length} failed, {result.checks.filter((c) => c.status === "unknown").length} unknown
            </span>
          </div>

          <div className="mt-6">
            <DataNote compact />
          </div>
          <p className="mt-4 text-[13px]">
            <Link href="/history" className="font-semibold text-accent hover:underline">
              See past audits →
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}

export default function AuditPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted">Loading audit…</div>}>
      <AuditInner />
    </Suspense>
  );
}
