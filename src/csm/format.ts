export function money(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(n);
}

export function compactMoney(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return money(n);
}

export function pct(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  // Accept both 0.08 and 8 for convenience when callers pass ratio vs percent
  const value = Math.abs(n) <= 1.5 ? n * 100 : n;
  return `${value.toFixed(digits)}%`;
}

export function number(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("en-CA", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(n);
}

export function metricDisplay(
  value: number | null | undefined,
  unit: string,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const u = unit.toLowerCase();
  if (u.includes("%") || u === "percent" || u === "percentage") return pct(value);
  if (u.includes("second")) return `${number(value, 1)} s`;
  if (u.includes("count") || u === "#") return number(value, 0);
  return number(value, 2);
}

export function daysBetween(a: string, b: string): number | null {
  if (!a || !b) return null;
  const da = new Date(a);
  const db = new Date(b);
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return null;
  return Math.round((db.getTime() - da.getTime()) / 86_400_000);
}

export function statusTone(
  status: string,
): "default" | "success" | "warn" | "danger" | "muted" {
  const s = status.toLowerCase();
  if (/(assigned|active|on track|completed|optimized|positive|reconciled)/.test(s))
    return "success";
  if (/(at risk|behind|blocked|renewal pending|unassigned|negative)/.test(s))
    return "danger";
  if (/(planned|emerging|under review|in progress|agreed|review)/.test(s))
    return "warn";
  if (/(inactive|n\/a|no data|unknown)/.test(s)) return "muted";
  return "default";
}
