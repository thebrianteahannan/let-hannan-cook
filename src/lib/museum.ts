import { emptyCookedStars, summarizeRatings, type CookedStarsInfo } from "@/lib/cooked-stars";
import { getDb } from "@/lib/db";
import { decodeHtml } from "@/lib/format";
import { includedOwners } from "@/lib/household";
import { recipeNeedMany } from "@/lib/pantry";
import { bringHints, latestPantryItems } from "@/lib/pantry-store";
import { RECIPE_SELECT, recipeById, toCard, type RecipeRow } from "@/lib/recipes";
import { todayYmd } from "@/lib/recipe-variants";
import type { RecipeCard } from "@/lib/types";

export type MuseumEntry = RecipeCard &
  CookedStarsInfo & {
    archivedAt: string;
    rank: number;
    missing: string[];
    cookCost: number;
    shopCost: number;
    bring?: { name: string; from: string }[];
    cooks: string[];
    mine: boolean;
    cookedOn: string | null;
  };

export type MuseumPick = {
  id: number;
  title: string;
  cuisine: string;
  imageUrl: string;
  cookTimeMin: number;
};

type MuseumRow = RecipeRow & {
  archivedAt: string;
  rank: number;
  guestId: number;
  cookName: string;
  cookedOn: string | null;
};

function notFound(message: string) {
  const err = new Error(message);
  (err as Error & { status: number }).status = 404;
  return err;
}

function compactRanks(ids?: number[]) {
  const db = getDb();
  const rows = ids
    ? ids.map((id) => ({ recipe_id: id }))
    : (db
        .prepare(
          `SELECT recipe_id FROM museum_recipes
           GROUP BY recipe_id
           ORDER BY MIN(CASE WHEN rank > 0 THEN rank ELSE 99999 END), MAX(created_at) DESC`,
        )
        .all() as { recipe_id: number }[]);
  const update = db.prepare("UPDATE museum_recipes SET rank = ? WHERE recipe_id = ?");
  rows.forEach((row, i) => update.run(i + 1, row.recipe_id));
}

function ownerFilter(viewerId: number) {
  return includedOwners(viewerId).ids;
}

function notAllowed(message: string, status = 400) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function ratingsFor(ids: number[], viewerId: number) {
  const map = new Map<number, CookedStarsInfo>();
  if (!ids.length) return map;
  const placeholders = ids.map(() => "?").join(",");
  const rows = getDb()
    .prepare(
      `SELECT r.recipe_id AS recipeId, r.guest_id AS guestId, r.stars, COALESCE(g.display_name, '') AS name
       FROM cooked_ratings r
       LEFT JOIN guests g ON g.id = r.guest_id
       WHERE r.recipe_id IN (${placeholders})`,
    )
    .all(...ids) as { recipeId: number; guestId: number; stars: number; name: string }[];
  const grouped = new Map<number, { guestId: number; name: string; stars: number }[]>();
  for (const row of rows) {
    const list = grouped.get(row.recipeId) || [];
    list.push({ guestId: row.guestId, name: row.name, stars: row.stars });
    grouped.set(row.recipeId, list);
  }
  for (const id of ids) map.set(id, summarizeRatings(grouped.get(id) || [], viewerId));
  return map;
}

export function houseCooked(recipeId: number) {
  return Boolean(getDb().prepare("SELECT 1 FROM museum_recipes WHERE recipe_id = ?").get(recipeId));
}

export function cookedRatingFor(recipeId: number, viewerId: number) {
  const mine = getDb()
    .prepare("SELECT cooked_on AS cookedOn FROM museum_recipes WHERE recipe_id = ? AND guest_id = ?")
    .get(recipeId, viewerId) as { cookedOn: string | null } | undefined;
  const house = getDb()
    .prepare("SELECT MAX(cooked_on) AS cookedOn FROM museum_recipes WHERE recipe_id = ?")
    .get(recipeId) as { cookedOn: string | null };
  return {
    inMuseum: inMuseum(recipeId, viewerId),
    houseCooked: houseCooked(recipeId),
    cookedOn: mine?.cookedOn || house.cookedOn || null,
    ...ratingsFor([recipeId], viewerId).get(recipeId)!,
  };
}

export function cookedCountsByOwner() {
  const rows = getDb()
    .prepare("SELECT guest_id AS id, COUNT(*) AS n FROM museum_recipes GROUP BY guest_id")
    .all() as { id: number; n: number }[];
  return new Map(rows.map((row) => [row.id, row.n]));
}

export function museumMineIds(guestId: number) {
  return (getDb().prepare("SELECT recipe_id AS id FROM museum_recipes WHERE guest_id = ?").all(guestId) as { id: number }[]).map(
    (row) => row.id,
  );
}

type GroupedRow = MuseumRow & { cooks: string[]; cookIds: number[]; mine: boolean; viewerCookedOn: string | null };

function groupedMuseum(rows: MuseumRow[], viewerId: number): GroupedRow[] {
  const grouped = new Map<number, GroupedRow>();
  for (const row of rows) {
    const cur = grouped.get(row.id);
    if (!cur) {
      grouped.set(row.id, {
        ...row,
        cooks: row.cookName ? [row.cookName] : [],
        cookIds: [row.guestId],
        mine: row.guestId === viewerId,
        cookedOn: row.cookedOn,
        viewerCookedOn: row.guestId === viewerId ? row.cookedOn : null,
      });
      continue;
    }
    if (row.cookName && !cur.cooks.includes(row.cookName)) cur.cooks.push(row.cookName);
    if (!cur.cookIds.includes(row.guestId)) cur.cookIds.push(row.guestId);
    if (row.archivedAt > cur.archivedAt) cur.archivedAt = row.archivedAt;
    if (row.rank && (!cur.rank || row.rank < cur.rank)) cur.rank = row.rank;
    if (row.cookedOn && (!cur.cookedOn || row.cookedOn > cur.cookedOn)) cur.cookedOn = row.cookedOn;
    if (row.guestId === viewerId) cur.viewerCookedOn = row.cookedOn;
    cur.mine = cur.cookIds.includes(viewerId);
  }
  return [...grouped.values()];
}

export function listMuseum(viewerId: number): MuseumEntry[] {
  const db = getDb();
  const ids = ownerFilter(viewerId);
  const ranked = db.prepare("SELECT recipe_id, MIN(rank) AS rank FROM museum_recipes GROUP BY recipe_id").all() as {
    recipe_id: number;
    rank: number;
  }[];
  if (ranked.some((row) => !row.rank) || new Set(ranked.map((row) => row.rank)).size !== ranked.length) compactRanks();
  if (!ids.length) return [];
  const placeholders = ids.map(() => "?").join(",");
  const rows = db
    .prepare(
      `SELECT r.${RECIPE_SELECT.split(", ").join(", r.")}, m.created_at AS archivedAt, m.rank AS rank,
              m.guest_id AS guestId, COALESCE(g.display_name, '') AS cookName, m.cooked_on AS cookedOn
       FROM recipes r
       JOIN museum_recipes m ON m.recipe_id = r.id
       LEFT JOIN guests g ON g.id = m.guest_id
       WHERE m.guest_id IN (${placeholders})
       ORDER BY m.rank ASC, m.created_at DESC`,
    )
    .all(...ids) as MuseumRow[];
  const grouped = groupedMuseum(rows, viewerId);
  const needs = recipeNeedMany(
    grouped.map((row) => row.id),
    latestPantryItems(viewerId),
  );
  const stars = ratingsFor(
    grouped.map((row) => row.id),
    viewerId,
  );
  return grouped.map((row) => {
    const need = needs.get(row.id);
    const missing = need?.missing || [];
    return {
      ...toCard(row),
      archivedAt: row.archivedAt,
      rank: row.rank,
      missing,
      cookCost: need?.cookCost ?? 0,
      shopCost: need?.shopCost ?? 0,
      bring: bringHints(missing, viewerId),
      cooks: row.cooks,
      mine: row.mine,
      cookedOn: row.viewerCookedOn || row.cookedOn,
      ...(stars.get(row.id) || emptyCookedStars),
    };
  });
}

export function museumCatalog(viewerId: number): MuseumPick[] {
  const have = new Set(museumMineIds(viewerId));
  const rows = getDb()
    .prepare(
      `SELECT id, title, cuisine, image_url AS imageUrl, cook_time_min AS cookTimeMin
       FROM recipes WHERE active = 1 ORDER BY title`,
    )
    .all() as MuseumPick[];
  return rows.filter((row) => !have.has(row.id)).map((row) => ({ ...row, title: decodeHtml(row.title) }));
}

function payload(viewerId: number) {
  return { recipes: listMuseum(viewerId), catalog: museumCatalog(viewerId), mineIds: museumMineIds(viewerId) };
}

export function addToMuseum(guestId: number, recipeId: number) {
  if (!recipeById(recipeId)) throw notFound("Recipe not found");
  const db = getDb();
  const existing = db.prepare("SELECT MIN(rank) AS n FROM museum_recipes WHERE recipe_id = ?").get(recipeId) as { n: number | null };
  const next =
    existing.n && existing.n > 0
      ? existing.n
      : (db.prepare("SELECT COALESCE(MAX(rank), 0) AS n FROM museum_recipes").get() as { n: number }).n + 1;
  db.prepare(
    "INSERT OR IGNORE INTO museum_recipes (recipe_id, guest_id, created_at, rank, cooked_on) VALUES (?, ?, ?, ?, ?)",
  ).run(recipeId, guestId, new Date().toISOString(), next, todayYmd());
  return payload(guestId);
}

export function setMuseumCookedOn(guestId: number, recipeId: number, cookedOn: string | null) {
  if (!recipeById(recipeId)) throw notFound("Recipe not found");
  if (!inMuseum(recipeId, guestId)) {
    if (!cookedOn) throw notAllowed("Mark it cooked first");
    addToMuseum(guestId, recipeId);
  }
  getDb()
    .prepare("UPDATE museum_recipes SET cooked_on = ? WHERE recipe_id = ? AND guest_id = ?")
    .run(cookedOn, recipeId, guestId);
  return { ...payload(guestId), ...cookedRatingFor(recipeId, guestId) };
}

export function removeFromMuseum(guestId: number, recipeId: number) {
  getDb().prepare("DELETE FROM museum_recipes WHERE recipe_id = ? AND guest_id = ?").run(recipeId, guestId);
  return payload(guestId);
}

export function reorderMuseum(guestId: number, ids: number[]) {
  const have = new Set(listMuseum(guestId).map((row) => row.id));
  const unique = ids.filter((id, i) => have.has(id) && ids.indexOf(id) === i);
  if (unique.length !== have.size) {
    const err = new Error("Send the full museum order");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  compactRanks(unique);
  return payload(guestId);
}

export function inMuseum(recipeId: number, guestId: number) {
  return Boolean(getDb().prepare("SELECT 1 FROM museum_recipes WHERE recipe_id = ? AND guest_id = ?").get(recipeId, guestId));
}

export function rateCooked(guestId: number, recipeId: number, stars: number) {
  if (!recipeById(recipeId)) throw notFound("Recipe not found");
  if (!houseCooked(recipeId)) throw notAllowed("Mark it cooked first, then rate it");
  getDb()
    .prepare(
      `INSERT INTO cooked_ratings (recipe_id, guest_id, stars, created_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(recipe_id, guest_id) DO UPDATE SET stars = excluded.stars`,
    )
    .run(recipeId, guestId, stars, new Date().toISOString());
  return { ...payload(guestId), ...cookedRatingFor(recipeId, guestId) };
}
