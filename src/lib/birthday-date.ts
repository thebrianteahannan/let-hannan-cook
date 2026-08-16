export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

export function parseBirthday(raw: string) {
  const text = raw.trim();
  if (!text) return "";
  const match = text.match(/^(\d{1,2})-(\d{1,2})$/);
  if (!match) throw fail("Use a month and day", 400);
  const month = Number(match[1]);
  const day = Number(match[2]);
  const probe = new Date(2024, month - 1, day);
  if (month < 1 || month > 12 || probe.getMonth() !== month - 1 || probe.getDate() !== day) {
    throw fail("That is not a real date", 400);
  }
  return `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function daysUntilBirthday(mmdd: string, from = new Date()) {
  if (!mmdd) return null;
  const [month, day] = mmdd.split("-").map(Number);
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let next = new Date(from.getFullYear(), month - 1, day);
  if (next < start) next = new Date(from.getFullYear() + 1, month - 1, day);
  return Math.round((next.getTime() - start.getTime()) / 86400000);
}

export function formatBirthday(mmdd: string) {
  if (!mmdd) return "";
  const [month, day] = mmdd.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

export function whenBirthday(days: number | null) {
  if (days == null) return "";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}
