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

export function weekdayLabel(date: string, days = thisWeekDays()) {
  return days.find((row) => row.date === date)?.short || "";
}

export function toggleCookOn(current: string | null, next: string) {
  return current === next ? null : next;
}
