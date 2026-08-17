import { getDb } from "@/lib/db";

export type Kitchen = {
  id: number;
  displayName: string;
  admin: boolean;
  kitchenOn: boolean;
  eatingOn: boolean;
};

export function kitchenLabel(name: string) {
  const n = name.trim();
  if (!n) return "House pantry";
  return `${n}'s pantry`;
}

export function listKitchens(): Kitchen[] {
  return (
    getDb()
      .prepare(
        `SELECT id, display_name AS displayName, is_host AS admin, COALESCE(kitchen_on, 0) AS kitchenOn,
                COALESCE(eating_on, 1) AS eatingOn
         FROM guests
         WHERE is_host = 1 OR pin != ''
         ORDER BY display_name`,
      )
      .all() as { id: number; displayName: string; admin: number; kitchenOn: number; eatingOn: number }[]
  ).map((row) => ({
    id: row.id,
    displayName: row.displayName,
    admin: Boolean(row.admin),
    kitchenOn: Boolean(row.kitchenOn),
    eatingOn: Boolean(row.eatingOn),
  }));
}

function houseAdminId(kitchens: { id: number; admin?: boolean }[]) {
  const admins = kitchens.filter((k) => k.admin).sort((a, b) => a.id - b.id);
  return admins[0]?.id;
}

export function resolveIncludedOwners(
  kitchens: { id: number; kitchenOn: boolean; admin?: boolean }[],
  viewerId?: number,
) {
  const houseId = houseAdminId(kitchens);
  if (viewerId) {
    const viewer = kitchens.find((k) => k.id === viewerId);
    if (!viewer?.kitchenOn) return { ids: [viewerId], includeHouse: false };
  }
  const ids = kitchens.filter((k) => k.kitchenOn).map((k) => k.id);
  return { ids, includeHouse: Boolean(houseId && ids.includes(houseId)) };
}

export function pickLatestByOwner<T extends { ownerId: number | null }>(
  snaps: T[],
  ownerIds: number[],
  includeHouse: boolean,
  kitchenIds: number[],
) {
  const want = new Set(ownerIds);
  const named = new Set(kitchenIds);
  const seen = new Set<string>();
  const out: T[] = [];
  for (const snap of snaps) {
    const oid = snap.ownerId;
    const house = oid == null || oid === 0 || !named.has(oid);
    const key = house ? "house" : String(oid);
    if (house ? !includeHouse : !want.has(oid as number)) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(snap);
  }
  return out;
}

export function snapshotInView(
  ownerId: number | null,
  ownerIds: number[],
  includeHouse: boolean,
  kitchenIds: number[],
) {
  const named = new Set(kitchenIds);
  const house = ownerId == null || ownerId === 0 || !named.has(ownerId);
  return house ? includeHouse : ownerIds.includes(ownerId);
}

export function setKitchenOn(id: number, on: boolean) {
  const result = getDb().prepare("UPDATE guests SET kitchen_on = ? WHERE id = ?").run(on ? 1 : 0, id);
  if (!result.changes) {
    const err = new Error("Person not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  return listKitchens();
}

export function includedOwners(viewerId?: number) {
  return resolveIncludedOwners(listKitchens(), viewerId);
}

export function justMineKitchen(viewerId?: number) {
  if (viewerId == null) return false;
  return listKitchens().find((row) => row.id === viewerId)?.kitchenOn === false;
}
