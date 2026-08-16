export const WEEKDAYS = [
  { key: "mon", label: "Monday", short: "Mon" },
  { key: "tue", label: "Tuesday", short: "Tue" },
  { key: "wed", label: "Wednesday", short: "Wed" },
  { key: "thu", label: "Thursday", short: "Thu" },
  { key: "fri", label: "Friday", short: "Fri" },
  { key: "sat", label: "Saturday", short: "Sat" },
  { key: "sun", label: "Sunday", short: "Sun" },
] as const;

export type WeekDay = {
  key: (typeof WEEKDAYS)[number]["key"];
  label: string;
  short: string;
  date: string;
  day: number;
  today: boolean;
};

function pad(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

export function ymd(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function weekMonday(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  return d;
}

function weekdayFor(d: Date): (typeof WEEKDAYS)[number] {
  return WEEKDAYS[(d.getDay() + 6) % 7] ?? WEEKDAYS[0];
}

export function dayFromDate(date: string, today = ymd(new Date())): WeekDay | null {
  const parts = date.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const d = new Date(parts[0] as number, (parts[1] as number) - 1, parts[2] as number);
  if (Number.isNaN(d.getTime())) return null;
  return { ...weekdayFor(d), date: ymd(d), day: d.getDate(), today: ymd(d) === today };
}

function shiftDays(now: Date, startOffset: number, count: number): WeekDay[] {
  const today = ymd(now);
  const out: WeekDay[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + startOffset + i);
    out.push({ ...weekdayFor(d), date: ymd(d), day: d.getDate(), today: ymd(d) === today });
  }
  return out;
}

export function thisWeekDays(now = new Date()): WeekDay[] {
  const start = weekMonday(now);
  const today = ymd(now);
  return WEEKDAYS.map((row, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const date = ymd(d);
    return { ...row, date, day: d.getDate(), today: date === today };
  });
}

export function upcomingDays(now = new Date(), ahead = 7): WeekDay[] {
  return shiftDays(now, 0, ahead + 1);
}

export function pastDays(now = new Date(), back = 7): WeekDay[] {
  return shiftDays(now, -back, back);
}

export function weekdayLabel(date: string) {
  return dayFromDate(date)?.short || "";
}

export function toggleCookOn(current: string | null, next: string) {
  return current === next ? null : next;
}
