import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import type { Guest } from "@/lib/types";

const GUEST_COOKIE = "guest_id";
const HOST_COOKIE = "host_ok";

export function hostPin() {
  return process.env.HOST_PIN || "23";
}

export async function readGuestId() {
  const jar = await cookies();
  const raw = jar.get(GUEST_COOKIE)?.value;
  if (!raw) return null;
  const id = Number(raw);
  return Number.isInteger(id) ? id : null;
}

export async function getGuest(): Promise<Guest | null> {
  const id = await readGuestId();
  if (!id) return null;
  const row = getDb()
    .prepare("SELECT id, display_name AS displayName, is_host AS isHost FROM guests WHERE id = ?")
    .get(id) as { id: number; displayName: string; isHost: number } | undefined;
  if (!row) return null;
  markGuestSeen(row.id);
  return { id: row.id, displayName: row.displayName, isHost: Boolean(row.isHost) };
}

export async function requireGuest() {
  const guest = await getGuest();
  if (!guest) {
    const err = new Error("Join the house first");
    (err as Error & { status: number }).status = 401;
    throw err;
  }
  return guest;
}

export async function isHost() {
  const jar = await cookies();
  return jar.get(HOST_COOKIE)?.value === "1";
}

export async function requireHost() {
  if (!(await isHost())) {
    const err = new Error("Admin PIN required");
    (err as Error & { status: number }).status = 403;
    throw err;
  }
}

export async function setGuestCookie(id: number) {
  const jar = await cookies();
  jar.set(GUEST_COOKIE, String(id), { httpOnly: true, sameSite: "lax", path: "/" });
  markGuestSeen(id);
}

export async function setHostCookie() {
  const jar = await cookies();
  jar.set(HOST_COOKIE, "1", { httpOnly: true, sameSite: "lax", path: "/" });
}

export async function clearHostCookie() {
  const jar = await cookies();
  jar.delete({ name: HOST_COOKIE, path: "/" });
}

export async function clearGuestCookie() {
  const jar = await cookies();
  jar.delete({ name: GUEST_COOKIE, path: "/" });
}

export async function clearSession() {
  const id = await readGuestId();
  if (id) clearGuestSeen(id);
  await clearGuestCookie();
  await clearHostCookie();
}

function markGuestSeen(id: number) {
  const db = getDb();
  const row = db.prepare("SELECT last_seen_at AS at FROM guests WHERE id = ?").get(id) as { at: string | null } | undefined;
  const now = Date.now();
  if (row?.at) {
    const prev = new Date(row.at).getTime();
    if (Number.isFinite(prev) && now - prev < 60_000) return;
  }
  db.prepare("UPDATE guests SET last_seen_at = ? WHERE id = ?").run(new Date(now).toISOString(), id);
}

function clearGuestSeen(id: number) {
  getDb().prepare("UPDATE guests SET last_seen_at = NULL WHERE id = ?").run(id);
}

export function ensureAdminGuest() {
  const db = getDb();
  const row = db.prepare("SELECT id FROM guests WHERE is_host = 1 ORDER BY id LIMIT 1").get() as { id: number } | undefined;
  if (row) return row.id;
  const result = db.prepare("INSERT INTO guests (display_name, is_host, pin, kitchen_on) VALUES (?, 1, ?, 0)").run(uniqueName("Admin"), "");
  return Number(result.lastInsertRowid);
}

export function uniqueName(base: string) {
  const db = getDb();
  const clean = base.trim().replace(/\s+/g, " ");
  const taken = db.prepare("SELECT display_name AS n FROM guests WHERE display_name = ? OR display_name LIKE ?").all(clean, `${clean}-%`) as { n: string }[];
  if (!taken.some((r) => r.n === clean)) return clean;
  let i = 2;
  while (taken.some((r) => r.n === `${clean}-${i}`)) i += 1;
  return `${clean}-${i}`;
}
