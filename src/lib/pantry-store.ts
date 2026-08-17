import { includedOwners, justMineKitchen, kitchenLabel, listKitchens, pickLatestByOwner, snapshotInView } from "@/lib/household";
import { getDb } from "@/lib/db";
import { dedupeItems, namesMatch, similarNames, norm } from "@/lib/pantry";
import { isFridgeItem } from "@/lib/pantry-receipt";
import { deleteSnapshotPhotoFiles, photosFor, saveSnapshotPhotos, type SnapshotPhoto } from "@/lib/pantry-photos";

export type SnapshotKind = "fridge" | "pantry" | "spice" | "garden";
const ITEM_KINDS: SnapshotKind[] = ["fridge", "pantry", "spice", "garden"];

export type PantrySnapshot = {
  id: number;
  createdAt: string;
  createdBy: string;
  ownerId: number | null;
  source: string;
  kind: SnapshotKind;
  items: string[];
  photos: SnapshotPhoto[];
};

export type BringHint = { name: string; from: string };

export function asSnapshotKind(value: unknown): SnapshotKind {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (raw === "spice" || raw === "spices") return "spice";
  if (raw === "garden") return "garden";
  if (raw === "pantry" || raw === "shelf" || raw === "cupboard") return "pantry";
  return "fridge";
}

function itemsFor(ids: number[]) {
  if (!ids.length) return new Map<number, string[]>();
  const placeholders = ids.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT snapshot_id AS snapshotId, name FROM pantry_snapshot_items WHERE snapshot_id IN (${placeholders}) ORDER BY name`)
    .all(...ids) as { snapshotId: number; name: string }[];
  const map = new Map<number, string[]>();
  for (const row of rows) {
    const list = map.get(row.snapshotId) || [];
    list.push(row.name);
    map.set(row.snapshotId, list);
  }
  return map;
}

type SnapRow = { id: number; createdAt: string; source: string; kind: string; createdBy: string; ownerId: number | null };

function toSnapshot(row: SnapRow, items: string[], photos: SnapshotPhoto[]): PantrySnapshot {
  return {
    ...row,
    kind: asSnapshotKind(row.kind),
    items,
    photos,
  };
}

function listSnapshots(kind: SnapshotKind): PantrySnapshot[] {
  const rows = getDb()
    .prepare(
      `SELECT s.id, s.created_at AS createdAt, s.source, COALESCE(s.kind, 'fridge') AS kind,
              COALESCE(s.owner_id, s.created_by) AS ownerId,
              COALESCE(og.display_name, g.display_name, '') AS createdBy
       FROM pantry_snapshots s
       LEFT JOIN guests g ON g.id = s.created_by
       LEFT JOIN guests og ON og.id = COALESCE(s.owner_id, s.created_by)
       WHERE COALESCE(s.kind, 'fridge') = ?
       ORDER BY s.created_at DESC, s.id DESC
       LIMIT 40`,
    )
    .all(kind) as SnapRow[];
  const ids = rows.map((r) => r.id);
  const items = itemsFor(ids);
  const photos = photosFor(ids);
  return rows.map((row) => toSnapshot(row, items.get(row.id) || [], photos.get(row.id) || []));
}

function clearSpiceRack() {
  getDb().prepare("DELETE FROM spice_rack").run();
}

function ensureSpiceFromRack() {
  if (listSnapshots("spice").length) return;
  const names = (getDb().prepare("SELECT name FROM spice_rack ORDER BY name").all() as { name: string }[]).map((row) => row.name);
  if (!names.length) return;
  const houseId = listKitchens().filter((k) => k.admin).sort((a, b) => a.id - b.id)[0]?.id ?? null;
  savePantrySnapshot(houseId, names, "spice rack", [], "spice");
  clearSpiceRack();
}

function kitchenIds() {
  return listKitchens().map((k) => k.id);
}

function latestByOwners(kind: SnapshotKind, ownerIds: number[], includeHouse: boolean) {
  return dedupeItems(
    pickLatestByOwner(listPantrySnapshots(kind), ownerIds, includeHouse, kitchenIds()).flatMap((snap) => snap.items),
  );
}

function kitchenItemLists() {
  return listKitchens().map((kitchen) => ({
    id: kitchen.id,
    displayName: kitchen.displayName,
    items: pantryItemsForKitchen(kitchen.id),
  }));
}

function latestForOwner(kind: SnapshotKind, guestId: number) {
  return listPantrySnapshots(kind).find((snap) => snap.ownerId === guestId) || null;
}

export function latestSpiceItems(viewerId?: number) {
  ensureSpiceFromRack();
  const owners = includedOwners(viewerId);
  return latestByOwners("spice", owners.ids, owners.includeHouse);
}

export function withSpiceRack(items: string[], viewerId?: number) {
  return dedupeItems([...items, ...latestSpiceItems(viewerId)]);
}

export function latestPantryParts(viewerId?: number) {
  const owners = includedOwners(viewerId);
  const fridge = latestByOwners("fridge", owners.ids, owners.includeHouse);
  const pantry = latestByOwners("pantry", owners.ids, owners.includeHouse);
  return {
    fridge,
    pantry,
    food: dedupeItems([...fridge, ...pantry]),
    spices: latestByOwners("spice", owners.ids, owners.includeHouse),
    garden: latestByOwners("garden", owners.ids, owners.includeHouse),
  };
}

export function latestPantryItems(viewerId?: number) {
  const parts = latestPantryParts(viewerId);
  return dedupeItems([...parts.food, ...parts.spices, ...parts.garden]);
}

export function listPantrySnapshots(kind: SnapshotKind = "fridge"): PantrySnapshot[] {
  if (kind === "spice") ensureSpiceFromRack();
  return listSnapshots(kind);
}

export function listPantrySnapshotsForViewer(kind: SnapshotKind, viewerId: number): PantrySnapshot[] {
  const owners = includedOwners(viewerId);
  const named = kitchenIds();
  return listPantrySnapshots(kind).filter((snap) => snapshotInView(snap.ownerId, owners.ids, owners.includeHouse, named));
}

export function pantryCountsByOwner() {
  const counts = new Map<number, { food: number; spice: number; garden: number }>();
  const ids = kitchenIds();
  for (const kind of ITEM_KINDS) {
    for (const snap of pickLatestByOwner(listPantrySnapshots(kind), ids, false, ids)) {
      if (snap.ownerId == null) continue;
      const cur = counts.get(snap.ownerId) || { food: 0, spice: 0, garden: 0 };
      if (kind === "fridge" || kind === "pantry") cur.food += snap.items.length;
      else cur[kind] = snap.items.length;
      counts.set(snap.ownerId, cur);
    }
  }
  return counts;
}

export function pantrySnapshotById(id: number): PantrySnapshot | null {
  const row = getDb()
    .prepare(
      `SELECT s.id, s.created_at AS createdAt, s.source, COALESCE(s.kind, 'fridge') AS kind,
              COALESCE(s.owner_id, s.created_by) AS ownerId,
              COALESCE(og.display_name, g.display_name, '') AS createdBy
       FROM pantry_snapshots s
       LEFT JOIN guests g ON g.id = s.created_by
       LEFT JOIN guests og ON og.id = COALESCE(s.owner_id, s.created_by)
       WHERE s.id = ?`,
    )
    .get(id) as SnapRow | undefined;
  if (!row) return null;
  return toSnapshot(row, itemsFor([id]).get(id) || [], photosFor([id]).get(id) || []);
}

export function savePantrySnapshot(
  guestId: number | null,
  rawItems: string[],
  source = "",
  photos: { bytes: Buffer; type: string }[] = [],
  kind: SnapshotKind = "fridge",
) {
  const items = dedupeItems(rawItems);
  if (!items.length) {
    const err = new Error("Add at least one item before saving");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  const db = getDb();
  const createdAt = new Date().toISOString();
  const result = db
    .prepare("INSERT INTO pantry_snapshots (created_at, created_by, source, kind, owner_id) VALUES (?, ?, ?, ?, ?)")
    .run(createdAt, guestId, source, kind, guestId);
  const id = Number(result.lastInsertRowid);
  const insert = db.prepare("INSERT INTO pantry_snapshot_items (snapshot_id, name) VALUES (?, ?)");
  for (const name of items) insert.run(id, name);
  saveSnapshotPhotos(id, photos);
  return pantrySnapshotById(id) as PantrySnapshot;
}

export function updatePantrySnapshot(id: number, rawItems: string[]) {
  const items = dedupeItems(rawItems);
  if (!items.length) {
    const err = new Error("Add at least one item before saving");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  if (!pantrySnapshotById(id)) {
    const err = new Error("Pantry snapshot not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  const db = getDb();
  db.prepare("DELETE FROM pantry_snapshot_items WHERE snapshot_id = ?").run(id);
  const insert = db.prepare("INSERT INTO pantry_snapshot_items (snapshot_id, name) VALUES (?, ?)");
  for (const name of items) insert.run(id, name);
  return pantrySnapshotById(id) as PantrySnapshot;
}

export function addItemsToLatest(guestId: number, rawItems: string[], kind: SnapshotKind = "fridge", source?: string) {
  const items = dedupeItems(rawItems);
  if (!items.length) {
    const err = new Error("Add an item");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  const latest = latestForOwner(kind, guestId);
  if (!latest) {
    const label = kind === "spice" ? "spice rack" : kind === "garden" ? "garden" : kind === "pantry" ? "pantry" : "fridge";
    return savePantrySnapshot(guestId, items, source || label, [], kind);
  }
  const snap = updatePantrySnapshot(latest.id, [...latest.items, ...items]);
  if (source === "receipt") {
    getDb().prepare("UPDATE pantry_snapshots SET created_at = ? WHERE id = ?").run(new Date().toISOString(), latest.id);
    return pantrySnapshotById(latest.id) as typeof snap;
  }
  return snap;
}

export function addItemToLatestPantry(guestId: number, rawName: string) {
  return addItemsToLatest(guestId, [rawName], isFridgeItem(rawName) ? "fridge" : "pantry");
}

export function removeFromLatest(kind: SnapshotKind, rawName: string, guestId?: number) {
  const latest = guestId ? latestForOwner(kind, guestId) : listPantrySnapshots(kind)[0];
  if (!latest) return null;
  const next = latest.items.filter((name) => norm(name) !== norm(rawName));
  if (!next.length) {
    deletePantrySnapshots([latest.id]);
    return null;
  }
  return updatePantrySnapshot(latest.id, next);
}

export function pantryItemsForKitchen(ownerId: number) {
  return dedupeItems([
    ...latestByOwners("fridge", [ownerId], false),
    ...latestByOwners("pantry", [ownerId], false),
    ...latestByOwners("spice", [ownerId], false),
    ...latestByOwners("garden", [ownerId], false),
  ]);
}

export function ownersForItem(name: string) {
  return kitchenItemLists()
    .filter((kitchen) => kitchen.items.some((item) => namesMatch(item, name) || similarNames(name, item)))
    .map((kitchen) => ({ id: kitchen.id, displayName: kitchen.displayName }));
}

export function bringHints(missing: string[], viewerId?: number): BringHint[] {
  if (!missing.length || justMineKitchen(viewerId)) return [];
  const included = new Set(includedOwners(viewerId).ids);
  const kitchens = kitchenItemLists();
  const out: BringHint[] = [];
  for (const name of [...new Set(missing)]) {
    const from = kitchens
      .filter((kitchen) => kitchen.id !== viewerId && !included.has(kitchen.id))
      .filter((kitchen) => kitchen.items.some((item) => namesMatch(item, name) || similarNames(name, item)))
      .map((kitchen) => kitchen.displayName);
    if (from.length) out.push({ name, from: from.join(", ") });
  }
  return out;
}

export function itemWhereLabel(name: string, viewerId?: number) {
  const included = new Set(includedOwners(viewerId).ids);
  const owners = ownersForItem(name);
  const here = owners.filter((owner) => included.has(owner.id));
  const bring = justMineKitchen(viewerId) ? [] : owners.filter((owner) => !included.has(owner.id) && owner.id !== viewerId);
  return {
    owner: here.map((owner) => kitchenLabel(owner.displayName)).join(", "),
    bringFrom: bring.map((owner) => owner.displayName).join(", "),
  };
}

export function deletePantrySnapshots(ids: number[]) {
  const unique = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))];
  if (!unique.length) {
    const err = new Error("Pick at least one snapshot");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  const db = getDb();
  const placeholders = unique.map(() => "?").join(",");
  const spice = db
    .prepare(`SELECT 1 AS ok FROM pantry_snapshots WHERE id IN (${placeholders}) AND COALESCE(kind, '') = 'spice' LIMIT 1`)
    .get(...unique) as { ok: number } | undefined;
  deleteSnapshotPhotoFiles(unique);
  db.prepare(`DELETE FROM pantry_snapshot_items WHERE snapshot_id IN (${placeholders})`).run(...unique);
  db.prepare(`DELETE FROM pantry_snapshots WHERE id IN (${placeholders})`).run(...unique);
  if (spice) clearSpiceRack();
  return unique;
}
