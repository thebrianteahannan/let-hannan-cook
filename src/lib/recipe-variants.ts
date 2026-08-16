export function variantRoot(parentId: number | null | undefined, id: number) {
  return parentId || id;
}

export function cookedWhen(row: { cookedOn?: string | null; archivedAt: string }) {
  if (row.cookedOn && row.cookedOn.trim()) return row.cookedOn.slice(0, 10);
  return row.archivedAt.slice(0, 10);
}

export function todayYmd(now = new Date()) {
  const m = now.getMonth() + 1;
  const d = now.getDate();
  return `${now.getFullYear()}-${m < 10 ? `0${m}` : m}-${d < 10 ? `0${d}` : d}`;
}

export function formatCookedDay(ymdOrIso: string) {
  const day = ymdOrIso.slice(0, 10);
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return day;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function versionLabel(row: { parentId?: number | null; variantNote?: string }) {
  const note = row.variantNote?.trim();
  if (note) return note;
  return row.parentId ? "House version" : "Original";
}

export function groupCooked<T extends { id: number; parentId?: number | null; rank: number; cookedOn?: string | null; archivedAt: string }>(
  rows: T[],
): T[][] {
  const map = new Map<number, T[]>();
  for (const row of rows) {
    const key = variantRoot(row.parentId, row.id);
    const list = map.get(key) || [];
    list.push(row);
    map.set(key, list);
  }
  const groups = [...map.values()].map((list) =>
    [...list].sort((a, b) => cookedWhen(b).localeCompare(cookedWhen(a)) || b.id - a.id),
  );
  groups.sort((a, b) => {
    const ra = Math.min(...a.map((row) => row.rank || 99999));
    const rb = Math.min(...b.map((row) => row.rank || 99999));
    if (ra !== rb) return ra - rb;
    return cookedWhen(b[0]!).localeCompare(cookedWhen(a[0]!));
  });
  return groups;
}

function parseQty(raw: string) {
  const text = raw.trim();
  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const n = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }
  if (text.includes("/")) {
    const [a, b] = text.split("/");
    const n = Number(a) / Number(b);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function parseIngredientLine(line: string): { name: string; quantity: number; unit: string; optional: boolean } | null {
  const text = line.trim();
  if (!text) return null;
  const optional = /\(\s*optional\s*\)/i.test(text);
  const clean = text.replace(/\(\s*optional\s*\)/i, "").trim();
  const qtyUnit = clean.match(/^((?:\d+\s+)?\d+\/\d+|\d+(?:\.\d+)?)\s+(\S+)\s+(.+)$/);
  if (qtyUnit) {
    return { quantity: parseQty(qtyUnit[1]), unit: qtyUnit[2], name: qtyUnit[3].trim().toLowerCase(), optional };
  }
  const qtyOnly = clean.match(/^((?:\d+\s+)?\d+\/\d+|\d+(?:\.\d+)?)\s+(.+)$/);
  if (qtyOnly) {
    return { quantity: parseQty(qtyOnly[1]), unit: "item", name: qtyOnly[2].trim().toLowerCase(), optional };
  }
  return { quantity: 1, unit: "item", name: clean.toLowerCase(), optional };
}

export function formatIngredientLine(ing: { quantity: number; unit: string; name: string; optional?: boolean }) {
  const qty = Number.isInteger(ing.quantity) ? String(ing.quantity) : String(ing.quantity);
  return `${qty} ${ing.unit} ${ing.name}${ing.optional ? " (optional)" : ""}`;
}
