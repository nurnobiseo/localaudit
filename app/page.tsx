import Link from "next/link";
import { AuditForm, DataNote, PageHead } from "../components/ui";

const HOW_IT_WORKS = [
  {
    n: "1",
    title: "Paste the business website link",
    body: "Any local business site — a dentist, a plumber, a restaurant, a salon. Add the business name, city and service if you know them; they make the local checks sharper.",
  },
  {
    n: "2",
    title: "The audit fetches the live page",
    body: "LocalAudit reads the homepage on the spot — title, meta description, headings, images, links, LocalBusiness schema, phone, address, maps, reviews and the technical basics. No paid API, no rank data, no guessing.",
  },
  {
    n: "3",
    title: "Get a score and a fix list",
    body: "A 0–100 score with a grade, grouped checks (Basics, Local signals, Trust, Technical), the fixes in priority order, and a CSV export of every check. Save it to your history and run it again after fixing.",
  },
];

export default function HomePage() {
  return (
    <div>
      <PageHead
        title="Local SEO audit for any business website"
        sub="Paste a link. Get a real score, a prioritised fix list, and every check explained in plain words — free forever, no login needed."
      />

      <AuditForm />

      <section className="mt-8">
        <h2 className="font-display text-lg font-bold text-ink">How it works</h2>
        <ol className="mt-3 space-y-3">
          {HOW_IT_WORKS.map((s) => (
            <li key={s.n} className="flex gap-3 rounded-[20px] bg-card px-4 py-4 shadow-sm">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink font-display text-sm font-bold text-white">
                {s.n}
              </span>
              <div>
                <p className="text-[13px] font-semibold text-ink">{s.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-lg font-bold text-ink">What a result looks like</h2>
        <p className="mt-1 text-[13px] text-muted">
          Example only — a sample result, not a real audit.
        </p>
        <div className="mt-3 overflow-hidden rounded-[20px] bg-card shadow-sm">
          <div className="flex flex-wrap items-center gap-3 border-b border-line/70 px-4 py-4">
            <span className="font-display text-3xl font-bold text-ink tnum">72</span>
            <span className="text-sm text-muted">/ 100</span>
            <span className="inline-block rounded-full bg-pillGreenBg px-3 py-1 font-display text-sm font-bold text-pillGreenText">
              Grade B
            </span>
            <span className="text-[13px] text-muted">Good — a few local signals to fix</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Check</th>
                <th>Group</th>
                <th>Status</th>
                <th className="num">Points</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium">Title tag present</td>
                <td className="text-muted">Basics</td>
                <td>
                  <span className="inline-block rounded-full bg-pillGreenBg px-2.5 py-0.5 text-[11px] font-semibold text-pillGreenText">
                    Pass
                  </span>
                </td>
                <td className="num tnum">5 / 5</td>
              </tr>
              <tr>
                <td className="font-medium">LocalBusiness schema (JSON-LD) present</td>
                <td className="text-muted">Local signals</td>
                <td>
                  <span className="inline-block rounded-full bg-pillRedBg px-2.5 py-0.5 text-[11px] font-semibold text-pillRedText">
                    Fail
                  </span>
                </td>
                <td className="num tnum">0 / 8</td>
              </tr>
              <tr>
                <td className="font-medium">Phone number on the page</td>
                <td className="text-muted">Local signals</td>
                <td>
                  <span className="inline-block rounded-full bg-pillGreenBg px-2.5 py-0.5 text-[11px] font-semibold text-pillGreenText">
                    Pass
                  </span>
                </td>
                <td className="num tnum">6 / 6</td>
              </tr>
            </tbody>
          </table>
          <p className="border-t border-line/70 px-4 py-3 text-[13px] text-muted">
            A real audit runs 22 checks like these and lists the failed ones first, with plain
            advice for each.
          </p>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-lg font-bold text-ink">What the audit checks</h2>
        <div className="mt-3 overflow-hidden rounded-[20px] bg-card shadow-sm">
          <table className="data-table">
            <thead>
              <tr>
                <th>Group</th>
                <th>What it looks at</th>
                <th className="num">Points</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium">Basics</td>
                <td>Title, meta description, H1, viewport, canonical</td>
                <td className="num tnum">30</td>
              </tr>
              <tr>
                <td className="font-medium">Local signals</td>
                <td>LocalBusiness schema, phone, address, NAP, city, service, Google Maps</td>
                <td className="num tnum">38</td>
              </tr>
              <tr>
                <td className="font-medium">Trust</td>
                <td>Reviews wording, social profiles, opening hours</td>
                <td className="num tnum">14</td>
              </tr>
              <tr>
                <td className="font-medium">Technical</td>
                <td>HTTPS, sitemap.xml, robots.txt, image alt text, server response time</td>
                <td className="num tnum">18</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-8">
        <DataNote />
      </div>

      <p className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/audit"
          className="rounded-full bg-ink px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-black"
        >
          Run a free audit →
        </Link>
        <Link
          href="/pricing"
          className="rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-ink shadow-sm hover:bg-card"
        >
          Pricing — free forever
        </Link>
      </p>
    </div>
  );
}
