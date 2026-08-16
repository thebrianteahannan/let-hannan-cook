import { daysUntilBirthday, parseBirthday } from "@/lib/birthday-date";
import type { BirthdayItem, BirthdayKind, BirthdayPerson } from "@/lib/birthday-kinds";
import { getDb } from "@/lib/db";
import { ensureDesserts } from "@/lib/desserts";
import { ensureDrinks } from "@/lib/drinks";
import { listHousePeople } from "@/lib/people";
import { ensureSnacks } from "@/lib/snacks";

export type { BirthdayItem, BirthdayKind, BirthdayPerson } from "@/lib/birthday-kinds";

const MAX_PER_KIND = 12;

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function itemsFor(guestId: number): BirthdayItem[] {
  const rows = getDb()
    .prepare(
      `SELECT w.kind, w.item_id AS itemId,
              CASE w.kind
                WHEN 'recipe' THEN r.title
                WHEN 'dessert' THEN d.name
                WHEN 'drink' THEN k.name
                WHEN 'snack' THEN s.name
              END AS title,
              CASE w.kind
                WHEN 'recipe' THEN r.cuisine
                WHEN 'dessert' THEN d.category
                WHEN 'drink' THEN k.category
                WHEN 'snack' THEN s.category
              END AS category,
              CASE w.kind
                WHEN 'recipe' THEN r.image_url
                WHEN 'dessert' THEN d.image_url
                WHEN 'drink' THEN k.image_url
                WHEN 'snack' THEN s.image_url
              END AS imageUrl
       FROM birthday_wishlist w
       LEFT JOIN recipes r ON w.kind = 'recipe' AND r.id = w.item_id
       LEFT JOIN desserts d ON w.kind = 'dessert' AND d.id = w.item_id
       LEFT JOIN drinks k ON w.kind = 'drink' AND k.id = w.item_id
       LEFT JOIN snacks s ON w.kind = 'snack' AND s.id = w.item_id
       WHERE w.guest_id = ?
       ORDER BY w.kind, w.created_at`,
    )
    .all(guestId) as BirthdayItem[];
  return rows.filter((row) => row.title);
}

function personFrom(guestId: number, displayName: string, birthdayMmdd: string): BirthdayPerson {
  return {
    guestId,
    displayName,
    birthdayMmdd,
    daysUntil: daysUntilBirthday(birthdayMmdd),
    items: itemsFor(guestId),
  };
}

export function birthdayPayload(guestId: number) {
  const meRow = getDb()
    .prepare("SELECT display_name AS displayName, birthday_mmdd AS birthdayMmdd FROM guests WHERE id = ?")
    .get(guestId) as { displayName: string; birthdayMmdd: string } | undefined;
  if (!meRow) throw fail("Join the house first", 401);
  const dates = new Map(
    (getDb().prepare("SELECT id, birthday_mmdd AS birthdayMmdd FROM guests").all() as { id: number; birthdayMmdd: string }[]).map(
      (row) => [row.id, row.birthdayMmdd || ""],
    ),
  );
  const house = listHousePeople()
    .map((row) => personFrom(row.id, row.displayName, dates.get(row.id) || ""))
    .sort((a, b) => {
      if (a.guestId === guestId) return -1;
      if (b.guestId === guestId) return 1;
      if (a.daysUntil == null && b.daysUntil == null) return a.displayName.localeCompare(b.displayName);
      if (a.daysUntil == null) return 1;
      if (b.daysUntil == null) return -1;
      return a.daysUntil - b.daysUntil || a.displayName.localeCompare(b.displayName);
    });
  return { me: personFrom(guestId, meRow.displayName, meRow.birthdayMmdd || ""), house };
}

export function setBirthday(guestId: number, raw: string) {
  const value = parseBirthday(raw);
  getDb().prepare("UPDATE guests SET birthday_mmdd = ? WHERE id = ?").run(value, guestId);
  return birthdayPayload(guestId);
}

function itemExists(kind: BirthdayKind, itemId: number) {
  if (kind === "recipe") return Boolean(getDb().prepare("SELECT id FROM recipes WHERE id = ? AND active = 1").get(itemId));
  if (kind === "dessert") {
    ensureDesserts();
    return Boolean(getDb().prepare("SELECT id FROM desserts WHERE id = ?").get(itemId));
  }
  if (kind === "drink") {
    ensureDrinks();
    return Boolean(getDb().prepare("SELECT id FROM drinks WHERE id = ?").get(itemId));
  }
  ensureSnacks();
  return Boolean(getDb().prepare("SELECT id FROM snacks WHERE id = ?").get(itemId));
}

export function toggleBirthdayItem(guestId: number, kind: BirthdayKind, itemId: number) {
  if (!itemExists(kind, itemId)) throw fail("That is not in the house catalogs", 404);
  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM birthday_wishlist WHERE guest_id = ? AND kind = ? AND item_id = ?")
    .get(guestId, kind, itemId);
  if (existing) {
    db.prepare("DELETE FROM birthday_wishlist WHERE guest_id = ? AND kind = ? AND item_id = ?").run(guestId, kind, itemId);
    return birthdayPayload(guestId);
  }
  const count = (db.prepare("SELECT COUNT(*) AS n FROM birthday_wishlist WHERE guest_id = ? AND kind = ?").get(guestId, kind) as { n: number }).n;
  if (count >= MAX_PER_KIND) throw fail(`Pick up to ${MAX_PER_KIND} ${kind === "recipe" ? "meals" : `${kind}s`}`, 400);
  db.prepare("INSERT INTO birthday_wishlist (guest_id, kind, item_id) VALUES (?, ?, ?)").run(guestId, kind, itemId);
  return birthdayPayload(guestId);
}

export function searchBirthdayCatalog(kind: BirthdayKind, q: string, category = "") {
  const needle = q.trim().toLowerCase();
  const cat = category.trim() && category !== "All" ? category.trim() : "";
  if (kind === "recipe") {
    if (!needle) return [];
    const rows = getDb()
      .prepare(
        `SELECT id, title, cuisine AS category, image_url AS imageUrl
         FROM recipes WHERE active = 1
         ORDER BY title`,
      )
      .all() as { id: number; title: string; category: string; imageUrl: string }[];
    return rows
      .filter((row) => row.title.toLowerCase().includes(needle) || row.category.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.title.toLowerCase().startsWith(needle)) - Number(a.title.toLowerCase().startsWith(needle)))
      .slice(0, 40);
  }
  if (kind === "dessert") ensureDesserts();
  else if (kind === "drink") ensureDrinks();
  else ensureSnacks();
  const table = kind === "dessert" ? "desserts" : kind === "drink" ? "drinks" : "snacks";
  const rows = getDb()
    .prepare(`SELECT id, name AS title, category, image_url AS imageUrl FROM ${table} ORDER BY name`)
    .all() as { id: number; title: string; category: string; imageUrl: string }[];
  return rows
    .filter((row) => {
      if (cat && row.category !== cat) return false;
      if (!needle) return true;
      return row.title.toLowerCase().includes(needle) || row.category.toLowerCase().includes(needle);
    })
    .slice(0, 40);
}
