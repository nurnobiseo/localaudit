"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GradeBadge, PageHead } from "../../components/ui";
import { loadHistory, type HistoryEntry } from "../../lib/audit";

export default function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setEntries(loadHistory());
    setLoaded(true);
  }, []);

  const removeOne = (at: string, url: string) => {
    const next = entries.filter((e) => !(e.at === at && e.url === url));
    setEntries(next);
    try {
      localStorage.setItem("localaudit-history", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const clearAll = () => {
    setEntries([]);
    try {
      localStorage.removeItem("localaudit-history");
    } catch {
      /* ignore */
    }
  };

  const auditHref = (e: HistoryEntry) => {
    const p = new URLSearchParams();
    p.set("url", e.url);
    if (e.businessName) p.set("name", e.businessName);
    if (e.city) p.set("city", e.city);
    if (e.service) p.set("service", e.service);
    return `/audit?${p.toString()}`;
  };

  return (
    <div>
      <PageHead
        title="Audit history"
        sub="Past audits saved in this browser. Click one to run it again — the page is fetched live, so the score can change."
        crumb="History"
      />

      {!loaded && <p className="text-sm text-muted">Loading history…</p>}

      {loaded && entries.length === 0 && (
        <div className="rounded-[20px] bg-card p-6 text-sm text-muted shadow-sm">
          No audits saved yet. Run your first audit and it will appear here.
          <p className="mt-3">
            <Link href="/audit" className="font-semibold text-coralDark hover:underline">
              Run a free audit →
            </Link>
          </p>
        </div>
      )}

      {loaded && entries.length > 0 && (
        <>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[13px] text-muted">
              {entries.length} audit{entries.length > 1 ? "s" : ""} saved in this browser.
            </p>
            <button
              onClick={clearAll}
              className="rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-ink shadow-sm hover:bg-pillRedBg"
            >
              Clear all
            </button>
          </div>
          <div className="overflow-x-auto rounded-[20px] bg-card shadow-sm">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Website</th>
                  <th>Business / city / service</th>
                  <th className="num">Score</th>
                  <th>Grade</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={`${e.at}-${e.url}`}>
                    <td className="max-w-[260px] break-words font-medium">
                      <Link href={auditHref(e)} className="text-ink hover:underline">
                        {e.url}
                      </Link>
                    </td>
                    <td className="max-w-[220px] break-words text-muted">
                      {[e.businessName, e.city, e.service].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="num tnum font-semibold">{e.score}</td>
                    <td>
                      <GradeBadge grade={e.grade} />
                    </td>
                    <td className="tnum text-muted">{new Date(e.at).toLocaleString()}</td>
                    <td>
                      <button
                        onClick={() => removeOne(e.at, e.url)}
                        className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-sm hover:bg-pillRedBg"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[13px] text-muted">
            History lives only in this browser. Sign in to also save audits to your account.
          </p>
        </>
      )}
    </div>
  );
}
