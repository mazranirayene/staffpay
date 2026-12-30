function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayStr(): string {
  return toDateStr(new Date());
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

/** 'YYYY-MM-DD' -> 'DD.MM.YYYY' */
export function formatDate(s: string | null | undefined): string {
  if (!s) return '-';
  const parts = String(s).slice(0, 10).split('-');
  if (parts.length !== 3) return String(s);
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function formatDateTime(iso: string | null | undefined, locale: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function weekdayName(s: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(parseDate(s));
}

export function initials(first: string | undefined, last: string | undefined): string {
  const a = (first || '').trim().charAt(0);
  const b = (last || '').trim().charAt(0);
  const res = `${a}${b}`.toUpperCase();
  return res || '?';
}

export function formatBytes(n: number): string {
  if (!n && n !== 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
