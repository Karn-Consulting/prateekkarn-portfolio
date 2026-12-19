// Weeks run Monday to Sunday on India dates, matching how visits are dated.
const iso = (d: Date) => d.toISOString().slice(0, 10);

export const isIsoDate = (s: string | null): s is string =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export const todayInIndia = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}

export function mondayOf(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  return addDays(date, -((d.getUTCDay() + 6) % 7));
}

const fmt = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(new Date(`${date}T00:00:00Z`));

export const formatDay = (date: string) => fmt(date, { weekday: "short", day: "numeric" });

export const formatWeek = (monday: string) =>
  `${fmt(monday, { day: "numeric", month: "short" })} – ${fmt(addDays(monday, 6), { day: "numeric", month: "short", year: "numeric" })}`;
