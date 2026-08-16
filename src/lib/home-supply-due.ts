export type HomeSupply = {
  id: number;
  name: string;
  note: string;
  needed: boolean;
  everyMonths: number | null;
  lastChanged: string | null;
  seeded: boolean;
  due: boolean;
  dueOn: string;
  dueLabel: string;
};

export function ymd(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addMonths(iso: string, months: number) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const next = new Date(y, m - 1 + months, d);
  return ymd(next);
}

function prettyMonth(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

export function supplyDue(lastChanged: string | null, everyMonths: number | null, today = ymd()) {
  if (!everyMonths || everyMonths < 1) return { due: false, dueOn: "", dueLabel: "" };
  if (!lastChanged) return { due: true, dueOn: "", dueLabel: "Set last changed" };
  const dueOn = addMonths(lastChanged, everyMonths);
  if (dueOn <= today) return { due: true, dueOn, dueLabel: `Due ${prettyMonth(dueOn)}` };
  return { due: false, dueOn, dueLabel: `Next ${prettyMonth(dueOn)}` };
}
