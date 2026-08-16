export const FOOD_FRESH_DAYS = 3;

export function foodSnapshotAgeDays(createdAt: string | null | undefined, now = Date.now()) {
  if (!createdAt) return null;
  const at = new Date(createdAt).getTime();
  if (!Number.isFinite(at)) return null;
  return Math.max(0, Math.floor((now - at) / 86_400_000));
}

export function foodSnapshotNeedsUpdate(createdAt: string | null | undefined, now = Date.now()) {
  if (!createdAt) return "missing" as const;
  const days = foodSnapshotAgeDays(createdAt, now);
  if (days == null) return "missing" as const;
  return days >= FOOD_FRESH_DAYS ? ("stale" as const) : null;
}

export function latestFoodCreatedAt(
  snaps: { ownerId?: number | null; createdAt: string }[],
  guestId?: number | null,
) {
  const mine = guestId ? snaps.find((snap) => snap.ownerId === guestId) : undefined;
  return (mine || snaps[0])?.createdAt ?? null;
}
