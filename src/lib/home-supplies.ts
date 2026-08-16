import { getDb } from "@/lib/db";
import { supplyDue, ymd, type HomeSupply } from "@/lib/home-supply-due";

export type { HomeSupply };

type SupplyRow = {
  id: number;
  name: string;
  note: string;
  needed: number;
  everyMonths: number | null;
  lastChanged: string | null;
  seeded: number;
  sortOrder: number;
};

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function tidyName(raw: string) {
  return raw.trim().replace(/\s+/g, " ").slice(0, 48);
}

function toSupply(row: SupplyRow): HomeSupply {
  const status = supplyDue(row.lastChanged, row.everyMonths);
  return {
    id: row.id,
    name: row.name,
    note: row.note,
    needed: Boolean(row.needed),
    everyMonths: row.everyMonths,
    lastChanged: row.lastChanged,
    seeded: Boolean(row.seeded),
    ...status,
  };
}

function allRows() {
  return getDb()
    .prepare(
      `SELECT id, name, note, needed, every_months AS everyMonths, last_changed AS lastChanged,
              seeded, sort_order AS sortOrder
       FROM home_supplies`,
    )
    .all() as SupplyRow[];
}

function payload() {
  const rows = allRows();
  const byId = new Map(rows.map((row) => [row.id, row.sortOrder]));
  return {
    items: rows
      .map(toSupply)
      .sort((a, b) => {
        const attention = Number(b.needed || b.due) - Number(a.needed || a.due);
        if (attention) return attention;
        return (byId.get(a.id) || 0) - (byId.get(b.id) || 0) || a.name.localeCompare(b.name);
      }),
  };
}

export function listHomeSupplies() {
  return payload().items;
}

export function addHomeSupply(rawName: string, everyMonths?: number | null) {
  const name = tidyName(rawName);
  if (!name) throw fail("Name is required", 400);
  const db = getDb();
  const exists = db.prepare("SELECT id FROM home_supplies WHERE lower(name) = lower(?)").get(name);
  if (exists) throw fail("That is already on the list", 400);
  const next = (db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM home_supplies").get() as { n: number }).n + 1;
  const months = everyMonths && everyMonths > 0 ? Math.min(36, Math.round(everyMonths)) : null;
  db.prepare("INSERT INTO home_supplies (name, every_months, seeded, sort_order) VALUES (?, ?, 0, ?)").run(name, months, next);
  return payload();
}

export function updateHomeSupply(
  id: number,
  patch: {
    needed?: boolean;
    note?: string;
    lastChanged?: string | null;
    everyMonths?: number | null;
    name?: string;
    gotIt?: boolean;
  },
) {
  const db = getDb();
  const row = db.prepare("SELECT id FROM home_supplies WHERE id = ?").get(id);
  if (!row) throw fail("Item not found", 404);
  if (patch.gotIt) {
    const current = db.prepare("SELECT every_months AS everyMonths FROM home_supplies WHERE id = ?").get(id) as {
      everyMonths: number | null;
    };
    if (current.everyMonths) db.prepare("UPDATE home_supplies SET needed = 0, last_changed = ? WHERE id = ?").run(ymd(), id);
    else db.prepare("UPDATE home_supplies SET needed = 0 WHERE id = ?").run(id);
    return payload();
  }
  if (typeof patch.needed === "boolean") {
    db.prepare("UPDATE home_supplies SET needed = ? WHERE id = ?").run(patch.needed ? 1 : 0, id);
  }
  if (patch.note !== undefined) {
    db.prepare("UPDATE home_supplies SET note = ? WHERE id = ?").run(patch.note.trim().slice(0, 80), id);
  }
  if (patch.name !== undefined) {
    const name = tidyName(patch.name);
    if (!name) throw fail("Name is required", 400);
    db.prepare("UPDATE home_supplies SET name = ? WHERE id = ?").run(name, id);
  }
  if (patch.everyMonths !== undefined) {
    const months = patch.everyMonths && patch.everyMonths > 0 ? Math.min(36, Math.round(patch.everyMonths)) : null;
    db.prepare("UPDATE home_supplies SET every_months = ? WHERE id = ?").run(months, id);
  }
  if (patch.lastChanged !== undefined) {
    const value = patch.lastChanged?.trim() || null;
    if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw fail("Use a date", 400);
    db.prepare("UPDATE home_supplies SET last_changed = ? WHERE id = ?").run(value, id);
  }
  return payload();
}

export function removeHomeSupply(id: number) {
  const result = getDb().prepare("DELETE FROM home_supplies WHERE id = ?").run(id);
  if (!result.changes) throw fail("Item not found", 404);
  return payload();
}
