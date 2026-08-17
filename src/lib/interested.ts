import { recipeAllergyNow } from "@/lib/allergies";
import { getDb } from "@/lib/db";
import { sharePct } from "@/lib/format";
import { includedOwners, listKitchens } from "@/lib/household";
import { recipeNeed, recipeNeedMany } from "@/lib/pantry";
import { bringHints, latestPantryItems, pantryItemsForKitchen, pantrySnapshotById } from "@/lib/pantry-store";
import { listPaidPrices } from "@/lib/receipts";
import { RECIPE_SELECT, recipeById, toCard, type RecipeRow } from "@/lib/recipes";
import { isSkipped } from "@/lib/recipe-skips";
import { estimateRecipeLines } from "@/lib/shop-prices";
import type { InterestedEntry, InterestedSource } from "@/lib/types";

const ENTRY_SELECT = `r.${RECIPE_SELECT.split(", ").join(", r.")}, p.guest_id AS guestId, p.snapshot_id AS snapshotId, s.created_at AS snapshotAt, p.source AS source, p.missing AS missing, p.cook_on AS cookOn, COALESCE(p.on_menu, 1) AS onMenu`;
const SOURCES = new Set<InterestedSource>(["museum", "recipes", "pantry"]);

type InterestedRow = RecipeRow & { guestId: number | null; snapshotId: number | null; snapshotAt: string | null; source: unknown; missing: unknown; cookOn: string | null; onMenu: number };

function asSource(raw: unknown, snapshotId: number | null): InterestedSource {
  if (snapshotId != null) return "pantry";
  return SOURCES.has(raw as InterestedSource) ? (raw as InterestedSource) : "recipes";
}

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function notFound(message: string) {
  return fail(message, 404);
}

function parseMissing(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((v) => String(v).trim().toLowerCase()).filter(Boolean);
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    return parseMissing(JSON.parse(raw));
  } catch {
    return [];
  }
}

function liveNeed(recipeId: number, viewerId?: number) {
  return recipeNeed(recipeId, latestPantryItems(viewerId));
}

function kitchenShares(ids: number[], viewerId: number) {
  const owners = includedOwners(viewerId);
  if (!owners.ids.length || !ids.length) return new Map<number, { name: string; pct: number }[]>();
  const names = new Map(listKitchens().map((row) => [row.id, row.displayName]));
  const solos = owners.ids.map((id) => ({
    name: id === viewerId ? "You" : names.get(id) || "Kitchen",
    need: recipeNeedMany(ids, pantryItemsForKitchen(id)),
  }));
  const out = new Map<number, { name: string; pct: number }[]>();
  for (const id of ids) {
    out.set(
      id,
      solos.map((row) => {
        const need = row.need.get(id);
        return { name: row.name, pct: sharePct(need?.have.length ?? 0, need?.missing.length ?? 0) };
      }),
    );
  }
  return out;
}

function toEntry(row: InterestedRow, viewerId?: number, shareMap?: Map<number, { name: string; pct: number }[]>): InterestedEntry {
  const snapshotId = row.snapshotId ?? null;
  const need = liveNeed(row.id, viewerId);
  const card = toCard(row);
  const allergy = recipeAllergyNow(card.title, card.ingredients.map((ing) => ing.name), viewerId) || undefined;
  const shares = shareMap ? shareMap.get(row.id) : viewerId != null ? kitchenShares([row.id], viewerId).get(row.id) : undefined;
  return {
    ...card,
    guestId: row.guestId ?? null,
    snapshotId,
    snapshotAt: row.snapshotAt ?? null,
    source: asSource(row.source, snapshotId),
    missing: need.missing,
    cookCost: need.cookCost,
    shopCost: need.shopCost,
    skipped: need.skipped,
    lines: estimateRecipeLines(card.ingredients, listPaidPrices()),
    bring: bringHints(need.missing.filter((name) => !isSkipped(need.skipped, name)), viewerId),
    allergy,
    cookOn: row.cookOn || null,
    onMenu: Boolean(row.onMenu),
    shares,
    togetherPct: shares && shares.length > 1 ? sharePct(need.have.length, need.missing.length) : undefined,
  };
}

function entryBy(recipeId: number, snapshotId: number | null, viewerId?: number): InterestedEntry | null {
  const row = (
    snapshotId == null
      ? getDb().prepare(`SELECT ${ENTRY_SELECT} FROM recipes r JOIN pantry_interested p ON p.recipe_id = r.id LEFT JOIN pantry_snapshots s ON s.id = p.snapshot_id WHERE r.id = ? AND p.snapshot_id IS NULL`)
      : getDb().prepare(`SELECT ${ENTRY_SELECT} FROM recipes r JOIN pantry_interested p ON p.recipe_id = r.id LEFT JOIN pantry_snapshots s ON s.id = p.snapshot_id WHERE r.id = ? AND p.snapshot_id = ?`)
  ).get(...(snapshotId == null ? [recipeId] : [recipeId, snapshotId])) as InterestedRow | undefined;
  return row ? toEntry(row, viewerId) : null;
}

function menuVisible(guestId: number | null, viewerId: number) {
  const owners = includedOwners(viewerId);
  if (guestId == null || guestId === 0) return owners.includeHouse;
  return owners.ids.includes(guestId);
}

export function listInterestedRecipes(viewerId?: number): InterestedEntry[] {
  const rows = getDb()
    .prepare(
      `SELECT ${ENTRY_SELECT}
       FROM recipes r
       JOIN pantry_interested p ON p.recipe_id = r.id
       LEFT JOIN pantry_snapshots s ON s.id = p.snapshot_id
       ORDER BY COALESCE(s.created_at, p.created_at) DESC, p.created_at DESC`,
    )
    .all() as InterestedRow[];
  const visible = rows.filter((row) => viewerId == null || menuVisible(row.guestId ?? null, viewerId));
  const shareMap = viewerId != null ? kitchenShares(visible.map((row) => row.id), viewerId) : undefined;
  return visible.map((row) => toEntry(row, viewerId, shareMap));
}

export function markInterested(guestId: number, recipeId: number, snapshotId: number | null = null, missing?: string[], source?: InterestedSource) {
  if (!recipeById(recipeId)) throw notFound("Recipe not found");
  if (snapshotId != null && !pantrySnapshotById(snapshotId)) throw notFound("Pantry snapshot not found");
  const existing = entryBy(recipeId, snapshotId, guestId);
  if (existing) return existing;
  const need = liveNeed(recipeId, guestId);
  const gaps = (missing ?? need.missing).filter((name) => !isSkipped(need.skipped, name));
  getDb()
    .prepare("INSERT INTO pantry_interested (recipe_id, snapshot_id, guest_id, missing, created_at, source, on_menu) VALUES (?, ?, ?, ?, ?, ?, 0)")
    .run(recipeId, snapshotId, guestId, JSON.stringify(parseMissing(gaps)), new Date().toISOString(), asSource(source, snapshotId));
  return entryBy(recipeId, snapshotId, guestId) as InterestedEntry;
}

function touchRow(recipeId: number, snapshotId: number | null, sql: string, value: string | number | null) {
  if (snapshotId == null) {
    getDb().prepare(`${sql} WHERE recipe_id = ? AND snapshot_id IS NULL`).run(value, recipeId);
  } else {
    getDb().prepare(`${sql} WHERE recipe_id = ? AND snapshot_id = ?`).run(value, recipeId, snapshotId);
  }
}

export function setCookOn(recipeId: number, snapshotId: number | null, cookOn: string | null) {
  if (!entryBy(recipeId, snapshotId)) throw notFound("That recipe is not on Menu");
  if (cookOn) {
    if (snapshotId == null) {
      getDb().prepare("UPDATE pantry_interested SET cook_on = ?, on_menu = 1 WHERE recipe_id = ? AND snapshot_id IS NULL").run(cookOn, recipeId);
    } else {
      getDb().prepare("UPDATE pantry_interested SET cook_on = ?, on_menu = 1 WHERE recipe_id = ? AND snapshot_id = ?").run(cookOn, recipeId, snapshotId);
    }
  } else {
    touchRow(recipeId, snapshotId, "UPDATE pantry_interested SET cook_on = ?", cookOn);
  }
  return entryBy(recipeId, snapshotId) as InterestedEntry;
}

export function setOnMenu(recipeId: number, snapshotId: number | null, onMenu: boolean) {
  if (!entryBy(recipeId, snapshotId)) throw notFound("That recipe is not on Menu");
  if (onMenu) {
    touchRow(recipeId, snapshotId, "UPDATE pantry_interested SET on_menu = ?", 1);
  } else {
    if (snapshotId == null) {
      getDb().prepare("UPDATE pantry_interested SET on_menu = 0, cook_on = NULL WHERE recipe_id = ? AND snapshot_id IS NULL").run(recipeId);
    } else {
      getDb().prepare("UPDATE pantry_interested SET on_menu = 0, cook_on = NULL WHERE recipe_id = ? AND snapshot_id = ?").run(recipeId, snapshotId);
    }
  }
  return entryBy(recipeId, snapshotId) as InterestedEntry;
}

export function unmarkInterested(recipeId: number, snapshotId: number | null = null) {
  if (snapshotId == null) {
    getDb().prepare("DELETE FROM pantry_interested WHERE recipe_id = ? AND snapshot_id IS NULL").run(recipeId);
    return;
  }
  getDb().prepare("DELETE FROM pantry_interested WHERE recipe_id = ? AND snapshot_id = ?").run(recipeId, snapshotId);
}

export function swapInterested(guestId: number, fromId: number, fromSnapshot: number | null, toId: number) {
  if (fromId === toId) throw fail("Pick a different recipe", 400);
  const from = entryBy(fromId, fromSnapshot, guestId);
  if (!from) throw notFound("That recipe is not on Menu");
  if (!from.cookOn) throw fail("That recipe is not on a night", 400);
  if (!recipeById(toId)) throw notFound("Recipe not found");
  const night = from.cookOn;
  const existing = entryBy(toId, null, guestId);
  unmarkInterested(fromId, fromSnapshot);
  if (existing) return setCookOn(toId, null, night);
  markInterested(guestId, toId, null, undefined, "recipes");
  return setCookOn(toId, null, night);
}
