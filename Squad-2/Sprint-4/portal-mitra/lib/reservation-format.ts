export const DASH = '—';

const dateFmt = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const stampFmt = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta',
});

export function formatVisitDate(value: string | null): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return DASH;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? DASH : dateFmt.format(d);
}

export function formatVisitTime(value: string | null): string {
  return value ?? DASH;
}

export function formatConfirmedAt(value: string | null): string {
  if (!value) return DASH;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? DASH : `${stampFmt.format(d)} WIB`;
}

export function orDash(value: string | null | undefined): string {
  return value && value.trim() ? value : DASH;
}
