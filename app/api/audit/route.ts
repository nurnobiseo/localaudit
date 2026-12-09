import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import {
  gradeFor,
  type AuditCheck,
  type AuditData,
  type AuditResult,
  type CheckGroup,
} from "../../../lib/audit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const FETCH_TIMEOUT_MS = 15000;
const AUX_TIMEOUT_MS = 8000;
const MAX_HTML_BYTES = 2_000_000;
const UA = "Mozilla/5.0 (compatible; LocalAuditBot/1.0; +https://localaudit.app)";

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase();
  return (
    h === "localhost" ||
    h.endsWith(".local") ||
    h === "0.0.0.0" ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    h === "::1" ||
    h === "[::1]"
  );
}

function normalizeInput(raw: string): URL | null {
  let s = (raw || "").trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (isPrivateHost(u.hostname)) return null;
    u.hash = "";
    return u;
  } catch {
    return null;
  }
}

function resolveUrl(raw: string | null | undefined, base: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim(), base);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

/** Read at most `maxBytes` from a response body, then cancel it. */
async function readCapped(res: Response, maxBytes: number): Promise<Uint8Array> {
  if (!res.body) {
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf.slice(0, maxBytes));
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.length;
      if (total >= maxBytes) break;
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      /* ignore */
    }
  }
  const out = new Uint8Array(Math.min(total, maxBytes));
  let off = 0;
  for (const c of chunks) {
    const n = Math.min(c.length, out.length - off);
    out.set(c.subarray(0, n), off);
    off += n;
    if (off >= out.length) break;
  }
  return out;
}

const LOCAL_BUSINESS_SUBTYPES = new Set([
  "Restaurant",
  "FoodEstablishment",
  "CafeOrCoffeeShop",
  "Bakery",
  "BarOrPub",
  "Dentist",
  "Physician",
  "MedicalClinic",
  "Hospital",
  "Pharmacy",
  "Plumber",
  "Electrician",
  "RoofingContractor",
  "GeneralContractor",
  "HomeAndConstructionBusiness",
  "AutomotiveBusiness",
  "AutoRepair",
  "AutoDealer",
  "Hotel",
  "Motel",
  "DaySpa",
  "HairSalon",
  "NailSalon",
  "BeautySalon",
  "HealthAndBeautyBusiness",
  "LegalService",
  "Attorney",
  "AccountingService",
  "RealEstateAgent",
  "TravelAgency",
  "Store",
  "GroceryStore",
  "ClothingStore",
  "Florist",
  "VeterinaryCare",
  "ExerciseGym",
  "ChildCare",
  "School",
  "ProfessionalService",
  "MovingCompany",
  "CleaningService",
]);

interface SchemaFound {
  found: boolean;
  type: string | null;
  name: string | null;
  telephone: string | null;
  addressText: string | null;
}

function findLocalBusiness(node: unknown, depth = 0): SchemaFound | null {
  if (!node || typeof node !== "object" || depth > 6) return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = findLocalBusiness(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  const types: string[] = [];
  const rawType = obj["@type"];
  if (typeof rawType === "string") types.push(rawType);
  if (Array.isArray(rawType)) for (const t of rawType) if (typeof t === "string") types.push(t);
  for (const t of types) {
    if (t === "LocalBusiness" || LOCAL_BUSINESS_SUBTYPES.has(t) || /Business$/.test(t)) {
      const addr = obj.address;
      let addressText: string | null = null;
      if (typeof addr === "string") addressText = addr;
      else if (addr && typeof addr === "object") {
        const a = addr as Record<string, unknown>;
        const parts = [a.streetAddress, a.addressLocality, a.addressRegion, a.postalCode]
          .filter((p) => typeof p === "string" && p)
          .join(", ");
        addressText = parts || null;
      }
      return {
        found: true,
        type: t,
        name: typeof obj.name === "string" ? obj.name : null,
        telephone: typeof obj.telephone === "string" ? obj.telephone : null,
        addressText,
      };
    }
  }
  const graph = obj["@graph"];
  if (graph) {
    const hit = findLocalBusiness(graph, depth + 1);
    if (hit) return hit;
  }
  for (const key of Object.keys(obj)) {
    if (key === "@graph") continue;
    const hit = findLocalBusiness(obj[key], depth + 1);
    if (hit) return hit;
  }
  return null;
}

const PHONE_RE = /(?:\+?1[-.\s])?(?:\(\d{3}\)\s?|\d{3}[-.\s])\d{3}[-.\s]\d{4}/;
const ADDRESS_RE =
  /\b\d{1,6}\s+[A-Za-z0-9'.\- ]{2,50}?\b(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Place|Pl|Highway|Hwy|Parkway|Pkwy)\b/i;
const HOURS_RE =
  /(opening hours|open now|hours of operation|business hours|open 24 hours|mon\s?[-–]\s?fri|monday\s?[-–]\s?friday|sun\s?[-–]\s?sat)/i;

const SOCIAL_DOMAINS: [RegExp, string][] = [
  [/facebook\.com/i, "Facebook"],
  [/instagram\.com/i, "Instagram"],
  [/yelp\.com/i, "Yelp"],
  [/tripadvisor\./i, "Tripadvisor"],
  [/linkedin\.com/i, "LinkedIn"],
  [/youtube\.com/i, "YouTube"],
  [/(^|\.)x\.com/i, "X"],
  [/twitter\.com/i, "X (Twitter)"],
];

function mk(
  id: string,
  group: CheckGroup,
  label: string,
  status: "pass" | "fail" | "unknown",
  maxPoints: number,
  detail: string,
  advice: string,
): AuditCheck {
  return { id, group, label, status, points: status === "pass" ? maxPoints : 0, maxPoints, detail, advice };
}

interface AuditInput {
  url: string;
  name: string;
  city: string;
  service: string;
}

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  return handle({
    url: p.get("url") || "",
    name: p.get("name") || "",
    city: p.get("city") || "",
    service: p.get("service") || "",
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<AuditInput>;
    return handle({
      url: body.url || "",
      name: body.name || "",
      city: body.city || "",
      service: body.service || "",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Send JSON like {"url": "https://example.com", "city": "Austin", "service": "plumber"}' },
      { status: 400 },
    );
  }
}

async function handle(input: AuditInput) {
  const started = Date.now();
  const startUrl = normalizeInput(input.url);
  if (!startUrl) {
    return NextResponse.json(
      { ok: false, error: "Enter a real website link, like https://example.com. Localhost and private addresses are blocked." },
      { status: 400 },
    );
  }
  const businessName = input.name.trim() || null;
  const city = input.city.trim() || null;
  const service = input.service.trim() || null;

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  const t0 = Date.now();
  let res: Response;
  try {
    res = await fetch(startUrl.toString(), {
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,*/*" },
    });
  } catch (e: unknown) {
    clearTimeout(t);
    const msg = e instanceof Error ? e.message : "fetch failed";
    const detail = /abort/i.test(msg) ? "The page timed out after 15 seconds." : "The page could not be reached.";
    return NextResponse.json({ ok: false, error: `${detail} Check the link and try again.` }, { status: 502 });
  } finally {
    clearTimeout(t);
  }
  const ttfbMs = Date.now() - t0;

  const finalUrl = res.url || startUrl.toString();
  const contentType = res.headers.get("content-type") || "";
  if (res.status >= 400) {
    return NextResponse.json(
      { ok: false, error: `The page returned HTTP ${res.status}, so it could not be checked. Try a page that loads in a browser.` },
      { status: 502 },
    );
  }
  if (!contentType.includes("text/html")) {
    return NextResponse.json(
      { ok: false, error: `This link is not an HTML page (content-type: ${contentType || "unknown"}). Paste a normal web page link.` },
      { status: 400 },
    );
  }

  let html = "";
  let sizeBytes = 0;
  try {
    const bytes = await readCapped(res, MAX_HTML_BYTES);
    sizeBytes = bytes.length;
    html = new TextDecoder("utf-8").decode(bytes);
  } catch {
    return NextResponse.json({ ok: false, error: "The page could not be read. Try again." }, { status: 502 });
  }
  const sizeKb = Math.round((sizeBytes / 1024) * 10) / 10;

  const $ = cheerio.load(html);
  const meta = (name: string): string | null => {
    const v =
      $(`meta[property="${name}"]`).attr("content") ?? $(`meta[name="${name}"]`).attr("content");
    return v && v.trim() ? v.trim() : null;
  };
  const title = $("title").first().text().trim() || null;
  const description = meta("description");
  const canonical = resolveUrl($('link[rel="canonical"]').attr("href"), finalUrl);
  const robots = meta("robots");
  const viewport = meta("viewport");
  const faviconRaw =
    $('link[rel="icon"]').attr("href") ??
    $('link[rel="shortcut icon"]').attr("href") ??
    $('link[rel="apple-touch-icon"]').attr("href");
  const favicon = resolveUrl(faviconRaw, finalUrl);
  const h1s = $("h1")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);
  const bodyText = $("body").text().replace(/\s+/g, " ").trim();
  const wordCount = bodyText ? bodyText.split(" ").length : 0;

  // Images + alt text
  const imgs = $("img").toArray();
  const imagesMissingAlt = imgs.filter((el) => {
    const alt = $(el).attr("alt");
    return alt === undefined || alt.trim() === "";
  }).length;

  // Links
  let internalLinks = 0;
  let externalLinks = 0;
  const hrefs: string[] = [];
  const finalOrigin = new URL(finalUrl).origin;
  $("a[href]").each((_, el) => {
    const raw = $(el).attr("href") || "";
    if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:")) return;
    hrefs.push(raw);
    try {
      const u = new URL(raw, finalUrl);
      if (u.protocol !== "http:" && u.protocol !== "https:") return;
      if (u.origin === finalOrigin) internalLinks++;
      else externalLinks++;
    } catch {
      /* ignore bad hrefs */
    }
  });

  // LocalBusiness JSON-LD
  let schema: SchemaFound = { found: false, type: null, name: null, telephone: null, addressText: null };
  $('script[type="application/ld+json"]').each((_, el) => {
    if (schema.found) return;
    const raw = $(el).contents().text();
    if (!raw.trim()) return;
    try {
      const parsed: unknown = JSON.parse(raw);
      const hit = findLocalBusiness(parsed);
      if (hit) schema = hit;
    } catch {
      /* malformed JSON-LD is ignored — the page simply has no usable schema */
    }
  });

  // Phone + address in visible text
  const phoneMatch = bodyText.match(PHONE_RE);
  const phoneFound = phoneMatch ? phoneMatch[0] : schema.telephone ?? null;
  const addressMatch = bodyText.match(ADDRESS_RE);
  const addressFound = addressMatch ? addressMatch[0].trim() : schema.addressText ?? null;

  // City / service placement
  const lowerTitle = (title ?? "").toLowerCase();
  const lowerH1 = h1s.join(" ").toLowerCase();
  const lowerBody = bodyText.toLowerCase();
  const whereFound = (needle: string): "title" | "H1" | "page text" | null => {
    const n = needle.toLowerCase();
    if (lowerTitle.includes(n)) return "title";
    if (lowerH1.includes(n)) return "H1";
    if (lowerBody.includes(n)) return "page text";
    return null;
  };
  const cityWhere = city ? whereFound(city) : null;
  const serviceWhere = service ? whereFound(service) : null;

  // NAP name check
  const nameInText =
    businessName === null ? null : lowerBody.includes(businessName.toLowerCase()) || lowerTitle.includes(businessName.toLowerCase());

  // Google Maps
  const mapsPresent = /google\.com\/maps|maps\.google\.com|maps\.app\.goo\.gl/i.test(html);

  // Opening hours mention
  const hoursMatch = bodyText.match(HOURS_RE);
  const hoursFound = hoursMatch ? hoursMatch[0] : null;

  // Reviews / testimonials
  const reviewMatches = bodyText.match(/review|testimonial/gi);
  const reviewCount = reviewMatches ? reviewMatches.length : 0;

  // Social profiles
  const socialFound: string[] = [];
  for (const [re, label] of SOCIAL_DOMAINS) {
    if (hrefs.some((h) => re.test(h)) && !socialFound.includes(label)) socialFound.push(label);
  }

  // Sitemap + robots.txt (best effort, in parallel)
  const origin = new URL(finalUrl).origin;
  const fetchAux = async (path: string): Promise<{ status: number | null; text: string }> => {
    const c = new AbortController();
    const timer = setTimeout(() => c.abort(), AUX_TIMEOUT_MS);
    try {
      const r = await fetch(origin + path, {
        redirect: "follow",
        signal: c.signal,
        headers: { "User-Agent": UA },
      });
      const text = r.status === 200 ? await r.text().catch(() => "") : "";
      return { status: r.status, text: text.slice(0, 20000) };
    } catch {
      return { status: null, text: "" };
    } finally {
      clearTimeout(timer);
    }
  };
  const [sitemap, robotsTxt] = await Promise.all([fetchAux("/sitemap.xml"), fetchAux("/robots.txt")]);

  const titleLen = title ? Array.from(title).length : 0;
  const descLen = description ? Array.from(description).length : 0;
  const isHttps = finalUrl.startsWith("https://");
  const altPct = imgs.length > 0 ? Math.round((imagesMissingAlt / imgs.length) * 100) : null;

  const checks: AuditCheck[] = [
    mk("title", "Basics", "Title tag present", title ? "pass" : "fail", 5,
      title ? `"${title}"` : "No <title> tag found.",
      title ? "Title is present." : "Add a <title> tag — without it, Google shows the URL instead of a headline."),
    mk("title-length", "Basics", "Title length 30–60 characters", title ? (titleLen >= 30 && titleLen <= 60 ? "pass" : "fail") : "fail", 5,
      title ? `${titleLen} characters` : "No title to measure.",
      titleLen < 30 ? "Make the title longer — under 30 characters wastes the headline space." : titleLen > 60 ? "Shorten the title — Google cuts it off after about 60 characters." : "Title length is in the ideal range."),
    mk("description", "Basics", "Meta description present", description ? "pass" : "fail", 5,
      description ? `"${description}"` : "No meta description found.",
      description ? "Meta description is present." : "Add a meta description — without it, Google writes its own snippet from your page text."),
    mk("description-length", "Basics", "Description length 50–160 characters", description ? (descLen >= 50 && descLen <= 160 ? "pass" : "fail") : "fail", 4,
      description ? `${descLen} characters` : "No description to measure.",
      descLen < 50 ? "Write a longer description — under 50 characters says almost nothing in search results." : descLen > 160 ? "Shorten the description — Google cuts it off after about 160 characters." : "Description length is in the ideal range."),
    mk("h1", "Basics", "Exactly one H1 heading", h1s.length === 1 ? "pass" : "fail", 4,
      h1s.length === 0 ? "No H1 on the page." : h1s.length === 1 ? `1 H1 — "${h1s[0]}"` : `${h1s.length} H1s — first: "${h1s[0]}"`,
      h1s.length === 0 ? "Add one H1 that names the business and service — Google uses it to understand the page." : h1s.length === 1 ? "One H1 — correct." : "Keep a single H1 per page and turn the extra ones into H2s."),
    mk("viewport", "Basics", "Mobile viewport tag present", viewport ? "pass" : "fail", 3,
      viewport ?? "No viewport meta tag found.",
      viewport ? "Viewport tag is present — the page can scale on phones." : "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> — without it the page looks tiny on phones."),
    mk("canonical", "Basics", "Canonical URL present", canonical ? "pass" : "fail", 4,
      canonical ?? "No canonical link found.",
      canonical ? "Canonical is present." : "Add a canonical link — without it, Google may index a duplicate or wrong URL."),

    mk("schema", "Local signals", "LocalBusiness schema (JSON-LD) present", schema.found ? "pass" : "fail", 8,
      schema.found ? `Found @type ${schema.type}${schema.name ? ` — "${schema.name}"` : ""}` : "No LocalBusiness JSON-LD found in any <script type=\"application/ld+json\"> block.",
      schema.found ? "LocalBusiness schema is present — Google can read the business details directly." : "Add LocalBusiness JSON-LD with name, address, phone and opening hours — it is the single strongest local signal on the page."),
    mk("phone", "Local signals", "Phone number on the page", phoneFound ? "pass" : "fail", 6,
      phoneFound ? `Found: ${phoneFound}` : "No US phone number found in the page text.",
      phoneFound ? "A phone number is visible on the page." : "Put the business phone number in the page text (and in the footer) so customers and Google can find it."),
    mk("address", "Local signals", "Street address on the page", addressFound ? "pass" : "fail", 6,
      addressFound ? `Found: ${addressFound}` : "No street address (number + street) found in the page text.",
      addressFound ? "A street address is visible on the page." : "Put the full street address on the page — local search needs a real address, not just a city name."),
    mk("nap", "Local signals", "Name, address and phone all present (NAP)", (() => {
      const parts: string[] = [];
      parts.push(nameInText === null ? "name: not checked (no business name given)" : nameInText ? "name: found" : "name: NOT found");
      parts.push(addressFound ? "address: found" : "address: NOT found");
      parts.push(phoneFound ? "phone: found" : "phone: NOT found");
      const ok = (nameInText === null || nameInText) && !!addressFound && !!phoneFound;
      return { status: ok ? ("pass" as const) : ("fail" as const), detail: parts.join(" · ") };
    })().status, 6, (() => {
      const parts: string[] = [];
      parts.push(nameInText === null ? "name: not checked (no business name given)" : nameInText ? "name: found" : "name: NOT found");
      parts.push(addressFound ? "address: found" : "address: NOT found");
      parts.push(phoneFound ? "phone: found" : "phone: NOT found");
      return parts.join(" · ");
    })(),
      "Show the exact same business name, address and phone on the website as on Google Business Profile — mismatched NAP hurts local rankings."),
    mk("city", "Local signals", city ? `City "${city}" in title, H1 or page text` : "City in title, H1 or page text", city ? (cityWhere ? "pass" : "fail") : "unknown", 4,
      city ? (cityWhere ? `Found in ${cityWhere}.` : `"${city}" does not appear in the title, H1 or page text.`) : "No city was given for this audit, so this could not be checked.",
      city ? (cityWhere ? "The city is mentioned where it matters." : `Mention "${city}" in the title or H1 — Google needs the city on the page to rank it locally.`) : "Run the audit again with a city to check this."),
    mk("service", "Local signals", service ? `Service "${service}" in title or H1` : "Service keyword in title or H1", service ? (serviceWhere === "title" || serviceWhere === "H1" ? "pass" : "fail") : "unknown", 4,
      service ? (serviceWhere ? `Found in ${serviceWhere}.` : `"${service}" does not appear in the title, H1 or page text.`) : "No service was given for this audit, so this could not be checked.",
      service ? (serviceWhere === "title" || serviceWhere === "H1" ? "The service keyword is in the title or H1." : `Put "${service}" in the title or H1 — the service is what local customers search for.`) : "Run the audit again with a service to check this."),
    mk("maps", "Local signals", "Google Maps embed or link on the page", mapsPresent ? "pass" : "fail", 4,
      mapsPresent ? "A google.com/maps link or embed was found." : "No Google Maps link or embed found.",
      mapsPresent ? "A Maps link is present — it helps customers find the business." : "Embed a Google Map or link to the business on Google Maps — it confirms the location for visitors and Google."),

    mk("reviews", "Trust", "Reviews or testimonials mentioned", reviewCount > 0 ? "pass" : "fail", 5,
      reviewCount > 0 ? `The words "review" / "testimonial" appear ${reviewCount} time${reviewCount > 1 ? "s" : ""} in the page text.` : 'No "review" or "testimonial" wording found in the page text.',
      reviewCount > 0 ? "Review wording is present on the page." : "Add a reviews or testimonials section — and link to your Google reviews. Social proof is a local ranking and trust signal."),
    mk("social", "Trust", "Social profiles linked", socialFound.length >= 2 ? "pass" : "fail", 5,
      socialFound.length > 0 ? `Found: ${socialFound.join(", ")}.` : "No Facebook, Instagram, Yelp, Tripadvisor, LinkedIn, YouTube or X links found.",
      socialFound.length >= 2 ? "At least two social profiles are linked." : "Link at least two social profiles (Facebook, Instagram, Yelp) — they back up that the business is real and active."),
    mk("hours", "Trust", "Opening hours mentioned", hoursFound ? "pass" : "fail", 4,
      hoursFound ? `Mentions "${hoursFound}" — this is a mention only, not verified hours.` : "No opening-hours wording found in the page text.",
      hoursFound ? "Opening hours are mentioned on the page." : "Show opening hours on the page (and keep the same hours in the LocalBusiness schema) — customers check before they visit."),

    mk("https", "Technical", "Page served over HTTPS", isHttps ? "pass" : "fail", 4,
      isHttps ? finalUrl : `The final URL is ${finalUrl} — not HTTPS.`,
      isHttps ? "HTTPS is on." : "Move the site to HTTPS — browsers warn visitors away from plain HTTP pages."),
    mk("sitemap", "Technical", "sitemap.xml exists and lists URLs", sitemap.status === null ? "unknown" : sitemap.status === 200 && (sitemap.text.includes("<urlset") || sitemap.text.includes("<sitemapindex")) ? "pass" : "fail", 5,
      sitemap.status === null ? "The sitemap request could not be completed, so this could not be checked." : sitemap.status === 200 ? (sitemap.text.includes("<urlset") || sitemap.text.includes("<sitemapindex") ? "sitemap.xml returns 200 and contains a URL list." : "sitemap.xml returns 200 but does not contain a <urlset> or <sitemapindex>.") : `sitemap.xml returns HTTP ${sitemap.status}.`,
      sitemap.status === 200 ? "Sitemap is present." : "Add a sitemap.xml listing the site's pages and link it in robots.txt — it helps Google find every page."),
    mk("robots", "Technical", "robots.txt exists", robotsTxt.status === null ? "unknown" : robotsTxt.status === 200 ? "pass" : "fail", 3,
      robotsTxt.status === null ? "The robots.txt request could not be completed, so this could not be checked." : robotsTxt.status === 200 ? "robots.txt returns 200." : `robots.txt returns HTTP ${robotsTxt.status}.`,
      robotsTxt.status === 200 ? "robots.txt is present." : "Add a robots.txt — even a simple one that allows crawling and points to the sitemap."),
    mk("images-alt", "Technical", "Images have alt text", imgs.length === 0 ? "unknown" : altPct !== null && altPct <= 10 ? "pass" : "fail", 3,
      imgs.length === 0 ? "No images on the page, so alt text could not be checked." : `${imagesMissingAlt} of ${imgs.length} images missing alt text (${altPct}%).`,
      imgs.length === 0 ? "Add images with descriptive alt text when the page has photos." : altPct !== null && altPct <= 10 ? "Alt text coverage is good." : "Add alt text to images — screen readers and Google Images both use it, and it is a local image-search signal."),
    mk("ttfb", "Technical", "Server responds fast (TTFB under 800 ms)", ttfbMs < 800 ? "pass" : "fail", 3,
      `Time to first byte: ${ttfbMs} ms.`,
      ttfbMs < 800 ? "Server response is fast." : "Speed up the server response — slow pages lose local visitors before the page even loads."),
  ];

  const score = checks.reduce((sum, c) => sum + c.points, 0);
  const { grade, label } = gradeFor(score);
  const fixFirst = checks
    .filter((c) => c.status === "fail")
    .sort((a, b) => b.maxPoints - a.maxPoints)
    .map((c) => `${c.label} — ${c.advice}`);

  const data: AuditData = {
    title,
    description,
    canonical,
    robots,
    viewport,
    favicon,
    h1Count: h1s.length,
    h1Text: h1s[0] ?? null,
    wordCount,
    ogTitle: meta("og:title"),
    ogDescription: meta("og:description"),
    twitterCard: meta("twitter:card"),
    imageCount: imgs.length,
    imagesMissingAlt,
    internalLinks,
    externalLinks,
    phoneFound,
    addressFound,
  };

  const result: AuditResult = {
    ok: true,
    url: startUrl.toString(),
    finalUrl,
    status: res.status,
    score,
    grade,
    gradeLabel: label,
    checks,
    fixFirst,
    summary: {
      nap: { name: nameInText, address: !!addressFound, phone: !!phoneFound },
      schema: { found: schema.found, type: schema.type },
      maps: mapsPresent,
      social: socialFound,
    },
    data,
    businessName,
    city,
    service,
    fetchedAt: new Date().toISOString(),
    ttfbMs,
    sizeKb,
    durationMs: Date.now() - started,
  };

  return NextResponse.json(result);
}
