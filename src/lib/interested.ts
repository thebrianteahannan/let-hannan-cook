import { recipeAllergyNow } from "@/lib/allergies";
import { getDb } from "@/lib/db";
import { recipeNeed } from "@/lib/pantry";
import { bringHints, latestPantryItems, pantrySnapshotById } from "@/lib/pantry-store";
import { listPaidPrices } from "@/lib/receipts";
import { RECIPE_SELECT, recipeById, toCard, type RecipeRow } from "@/lib/recipes";
import { isSkipped } from "@/lib/recipe-skips";
import { estimateRecipeLines } from "@/lib/shop-prices";
import type { InterestedEntry, InterestedSource } from "@/lib/types";

const ENTRY_SELECT = `r.${RECIPE_SELECT.split(", ").join(", r.")}, p.snapshot_id AS snapshotId, s.created_at AS snapshotAt, p.source AS source, p.missing AS missing, p.cook_on AS cookOn`;
const SOURCES = new Set<InterestedSource>(["museum", "recipes", "pantry"]);

type InterestedRow = RecipeRow & { snapshotId: number | null; snapshotAt: string | null; source: unknown; missing: unknown; cookOn: string | null };

function asSource(raw: unknown, snapshotId: number | null): InterestedSource {
  if (snapshotId != null) return "pantry";
  return SOURCES.has(raw as InterestedSource) ? (raw as InterestedSource) : "recipes";
}

function notFound(message: string) {
  const err = new Error(message);
  (err as Error & { status: number }).status = 404;
  return err;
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

function toEntry(row: InterestedRow, viewerId?: number): InterestedEntry {
  const snapshotId = row.snapshotId ?? null;
  const need = liveNeed(row.id, viewerId);
  const card = toCard(row);
  const allergy = recipeAllergyNow(card.title, card.ingredients.map((ing) => ing.name)) || undefined;
  return {
    ...card,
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
  return rows.map((row) => toEntry(row, viewerId));
}

export function markInterested(guestId: number, recipeId: number, snapshotId: number | null = null, missing?: string[], source?: InterestedSource) {
  if (!recipeById(recipeId)) throw notFound("Recipe not found");
  if (snapshotId != null && !pantrySnapshotById(snapshotId)) throw notFound("Pantry snapshot not found");
  const existing = entryBy(recipeId, snapshotId, guestId);
  if (existing) return existing;
  const need = liveNeed(recipeId, guestId);
  const gaps = (missing ?? need.missing).filter((name) => !isSkipped(need.skipped, name));
  getDb()
    .prepare("INSERT INTO pantry_interested (recipe_id, snapshot_id, guest_id, missing, created_at, source) VALUES (?, ?, ?, ?, ?, ?)")
    .run(recipeId, snapshotId, guestId, JSON.stringify(parseMissing(gaps)), new Date().toISOString(), asSource(source, snapshotId));
  return entryBy(recipeId, snapshotId, guestId) as InterestedEntry;
}

export function setCookOn(recipeId: number, snapshotId: number | null, cookOn: string | null) {
  if (!entryBy(recipeId, snapshotId)) throw notFound("That recipe is not on Cooking");
  if (snapshotId == null) {
    getDb().prepare("UPDATE pantry_interested SET cook_on = ? WHERE recipe_id = ? AND snapshot_id IS NULL").run(cookOn, recipeId);
  } else {
    getDb().prepare("UPDATE pantry_interested SET cook_on = ? WHERE recipe_id = ? AND snapshot_id = ?").run(cookOn, recipeId, snapshotId);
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
