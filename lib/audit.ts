export type CheckStatus = "pass" | "fail" | "unknown";
export type CheckGroup = "Basics" | "Local signals" | "Trust" | "Technical";

export interface AuditCheck {
  id: string;
  group: CheckGroup;
  label: string;
  status: CheckStatus;
  points: number;
  maxPoints: number;
  detail: string;
  advice: string;
}

export interface NapSummary {
  name: boolean | null;
  address: boolean;
  phone: boolean;
}

export interface AuditSummary {
  nap: NapSummary;
  schema: { found: boolean; type: string | null };
  maps: boolean;
  social: string[];
}

export interface AuditData {
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  viewport: string | null;
  favicon: string | null;
  h1Count: number;
  h1Text: string | null;
  wordCount: number;
  ogTitle: string | null;
  ogDescription: string | null;
  twitterCard: string | null;
  imageCount: number;
  imagesMissingAlt: number;
  internalLinks: number;
  externalLinks: number;
  phoneFound: string | null;
  addressFound: string | null;
}

export interface AuditResult {
  ok: true;
  url: string;
  finalUrl: string;
  status: number;
  score: number;
  grade: string;
  gradeLabel: string;
  checks: AuditCheck[];
  fixFirst: string[];
  summary: AuditSummary;
  data: AuditData;
  businessName: string | null;
  city: string | null;
  service: string | null;
  fetchedAt: string;
  ttfbMs: number;
  sizeKb: number;
  durationMs: number;
}

export function gradeFor(score: number): { grade: string; label: string } {
  if (score >= 90) return { grade: "A", label: "Excellent — this business site is in strong local shape" };
  if (score >= 75) return { grade: "B", label: "Good — a few local signals to fix" };
  if (score >= 60) return { grade: "C", label: "Needs work — local customers will struggle to find this business" };
  if (score >= 40) return { grade: "D", label: "Poor — most local signals are missing" };
  return { grade: "F", label: "Bad — start with the name, address, phone and schema" };
}

export function groupScore(checks: AuditCheck[], group: CheckGroup): { earned: number; max: number } {
  const g = checks.filter((c) => c.group === group);
  return {
    earned: g.reduce((s, c) => s + c.points, 0),
    max: g.reduce((s, c) => s + c.maxPoints, 0),
  };
}

function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function checksToCsv(result: AuditResult): string {
  const lines = [
    `LocalAudit report for ${result.finalUrl}`,
    `Score,${result.score}/100,Grade,${result.grade},Checked,${result.fetchedAt}`,
    "",
    "Check,Group,Status,Points,Max points,Detail,Advice",
  ];
  for (const c of result.checks) {
    lines.push(
      [c.label, c.group, c.status, c.points, c.maxPoints, c.detail, c.advice]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}

export interface HistoryEntry {
  url: string;
  businessName: string;
  city: string;
  service: string;
  score: number;
  grade: string;
  at: string;
}

export function saveHistory(entry: HistoryEntry): void {
  try {
    const raw = localStorage.getItem("localaudit-history");
    const list = raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
    const deduped = [
      entry,
      ...list.filter(
        (e) => !(e.url === entry.url && e.city === entry.city && e.service === entry.service),
      ),
    ].slice(0, 30);
    localStorage.setItem("localaudit-history", JSON.stringify(deduped));
  } catch {
    /* history is best-effort */
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem("localaudit-history");
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}
