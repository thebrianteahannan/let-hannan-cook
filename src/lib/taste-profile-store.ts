import { getDb } from "@/lib/db";
import { buildTasteProfile, emptyTaste, type TasteProfile, type TasteVote } from "@/lib/taste-profile";

type Row = { guestId: number; label: string; direction: string };

function add(out: TasteVote[], rows: Row[], group: TasteVote["group"]) {
  for (const row of rows) {
    if (row.direction !== "like" && row.direction !== "pass") continue;
    out.push({ guestId: row.guestId, group, label: row.label || "", direction: row.direction });
  }
}

function allVotes(): TasteVote[] {
  const db = getDb();
  const out: TasteVote[] = [];
  add(
    out,
    db
      .prepare(
        `SELECT s.guest_id AS guestId, r.cuisine AS label, s.direction
         FROM swipes s JOIN recipes r ON r.id = s.recipe_id WHERE r.active = 1`,
      )
      .all() as Row[],
    "cuisine",
  );
  add(
    out,
    db
      .prepare(
        `SELECT s.guest_id AS guestId, r.protein AS label, s.direction
         FROM swipes s JOIN recipes r ON r.id = s.recipe_id WHERE r.active = 1 AND TRIM(r.protein) != ''`,
      )
      .all() as Row[],
    "protein",
  );
  add(
    out,
    db
      .prepare(
        `SELECT s.guest_id AS guestId, c.name AS label, s.direction
         FROM category_swipes s JOIN recipe_categories c ON c.id = s.category_id`,
      )
      .all() as Row[],
    "cuisine",
  );
  add(
    out,
    db
      .prepare(
        `SELECT s.guest_id AS guestId, i.name AS label, s.direction
         FROM food_swipes s JOIN ingredients i ON i.id = s.ingredient_id`,
      )
      .all() as Row[],
    "food",
  );
  add(
    out,
    db
      .prepare(
        `SELECT s.guest_id AS guestId, n.category AS label, s.direction
         FROM snack_swipes s JOIN snacks n ON n.id = s.snack_id`,
      )
      .all() as Row[],
    "snack",
  );
  add(
    out,
    db
      .prepare(
        `SELECT s.guest_id AS guestId, d.category AS label, s.direction
         FROM drink_swipes s JOIN drinks d ON d.id = s.drink_id`,
      )
      .all() as Row[],
    "drink",
  );
  add(
    out,
    db
      .prepare(
        `SELECT s.guest_id AS guestId, d.category AS label, s.direction
         FROM dessert_swipes s JOIN desserts d ON d.id = s.dessert_id`,
      )
      .all() as Row[],
    "dessert",
  );
  add(
    out,
    db
      .prepare(
        `SELECT s.guest_id AS guestId, d.category AS label, s.direction
         FROM sauce_swipes s JOIN sauces d ON d.id = s.sauce_id`,
      )
      .all() as Row[],
    "sauce",
  );
  const stars = db
    .prepare(
      `SELECT t.guest_id AS guestId, r.cuisine AS cuisine, r.protein AS protein, t.stars AS stars
       FROM cooked_ratings t JOIN recipes r ON r.id = t.recipe_id WHERE r.active = 1`,
    )
    .all() as { guestId: number; cuisine: string; protein: string; stars: number }[];
  for (const row of stars) {
    if (row.stars >= 4) {
      if (row.cuisine) out.push({ guestId: row.guestId, group: "cuisine", label: row.cuisine, direction: "like" });
      if (row.protein) out.push({ guestId: row.guestId, group: "protein", label: row.protein, direction: "like" });
    } else if (row.stars <= 2) {
      if (row.cuisine) out.push({ guestId: row.guestId, group: "cuisine", label: row.cuisine, direction: "pass" });
      if (row.protein) out.push({ guestId: row.guestId, group: "protein", label: row.protein, direction: "pass" });
    }
  }
  return out;
}

export function tasteByGuest() {
  const grouped = new Map<number, TasteVote[]>();
  for (const vote of allVotes()) {
    const list = grouped.get(vote.guestId) || [];
    list.push(vote);
    grouped.set(vote.guestId, list);
  }
  const out = new Map<number, TasteProfile>();
  for (const [id, votes] of grouped) out.set(id, buildTasteProfile(votes));
  return out;
}

export function tasteForGuest(guestId: number): TasteProfile {
  return tasteByGuest().get(guestId) || emptyTaste();
}
