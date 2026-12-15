export function fmtKgs(n: number): string {
  const safe = Number.isFinite(n) ? Math.round(n) : 0;
  return `${new Intl.NumberFormat("ru-RU").format(safe)} сом`;
}

export function fmtCompactKgs(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const abs = Math.abs(n);
  const sign = n < 0 ? "−" : "";
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1000)}k`;
  return `${sign}${Math.round(abs)}`;
}

export function fmtPct(n: number, signed = false): string {
  if (!Number.isFinite(n)) return "0%";
  const sign = signed && n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

export function fmtMonths(m: number | null): string {
  if (m === null || !Number.isFinite(m)) return "Not reached";
  if (m === 0) return "0 mo";
  return `${m.toFixed(1)} mo`;
}

export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return new Intl.NumberFormat("ru-RU").format(Math.round(n));
}
