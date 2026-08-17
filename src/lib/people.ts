import { uniqueName } from "@/lib/auth";
import { allergiesByGuest, setAllergies } from "@/lib/allergies";
import { getDb } from "@/lib/db";
import { eatStyleByGuest, setEatStyle } from "@/lib/eat-style-store";
import { emptyTaste, type TasteProfile } from "@/lib/taste-profile";
import { tasteByGuest } from "@/lib/taste-profile-store";

export type HousePerson = {
  id: number;
  displayName: string;
  locked: boolean;
  admin: boolean;
  hasPin: boolean;
};

export type AdminPerson = HousePerson & {
  pin: string;
  failedAttempts: number;
  loggedIn: boolean;
  allergies: string[];
  eatStyle: string;
  eatNote: string;
  taste: TasteProfile;
};

type GuestPinRow = {
  id: number;
  displayName: string;
  pin: string;
  failedAttempts: number;
  locked: number;
  isHost: number;
  lastSeenAt: string | null;
};

const ONLINE_MS = 30 * 60 * 1000;

function isLoggedIn(at: string | null) {
  if (!at) return false;
  const t = new Date(at).getTime();
  return Number.isFinite(t) && Date.now() - t < ONLINE_MS;
}

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function digit(pin: string) {
  const value = pin.trim();
  if (!/^[0-9]$/.test(value)) throw fail("Code must be one digit, 0–9", 400);
  return value;
}

function toAdmin(
  row: GuestPinRow,
  allergies: string[],
  eat: { eatStyle: string; eatNote: string },
  taste: TasteProfile,
): AdminPerson {
  return {
    id: row.id,
    displayName: row.displayName,
    pin: row.pin,
    failedAttempts: row.failedAttempts,
    locked: Boolean(row.locked),
    admin: Boolean(row.isHost),
    hasPin: Boolean(row.pin),
    loggedIn: isLoggedIn(row.lastSeenAt),
    allergies,
    eatStyle: eat.eatStyle,
    eatNote: eat.eatNote,
    taste,
  };
}

function allPeople() {
  return getDb()
    .prepare(
      `SELECT id, display_name AS displayName, pin, failed_attempts AS failedAttempts, locked, is_host AS isHost,
              last_seen_at AS lastSeenAt
       FROM guests ORDER BY display_name`,
    )
    .all() as GuestPinRow[];
}

export function listHousePeople(): HousePerson[] {
  return allPeople()
    .filter((row) => row.pin || row.isHost)
    .map((row) => ({
      id: row.id,
      displayName: row.displayName,
      locked: Boolean(row.locked),
      admin: Boolean(row.isHost),
      hasPin: Boolean(row.pin),
    }));
}

export function listAdminPeople(): AdminPerson[] {
  const allergies = allergiesByGuest();
  const styles = eatStyleByGuest();
  const tastes = tasteByGuest();
  return allPeople().map((row) =>
    toAdmin(
      row,
      allergies.get(row.id) || [],
      styles.get(row.id) || { eatStyle: "", eatNote: "" },
      tastes.get(row.id) || emptyTaste(),
    ),
  );
}

export function createPerson(name: string, pin: string) {
  const displayName = uniqueName(name);
  const code = digit(pin);
  const result = getDb()
    .prepare("INSERT INTO guests (display_name, is_host, pin, kitchen_on) VALUES (?, 0, ?, 0)")
    .run(displayName, code);
  return { people: listAdminPeople(), id: Number(result.lastInsertRowid) };
}

export function setPersonPin(id: number, pin: string) {
  const code = digit(pin);
  const result = getDb()
    .prepare("UPDATE guests SET pin = ?, failed_attempts = 0, locked = 0 WHERE id = ?")
    .run(code, id);
  if (!result.changes) throw fail("Person not found", 404);
  return { people: listAdminPeople() };
}

export function unlockPerson(id: number) {
  const result = getDb().prepare("UPDATE guests SET failed_attempts = 0, locked = 0 WHERE id = ?").run(id);
  if (!result.changes) throw fail("Person not found", 404);
  return { people: listAdminPeople() };
}

export function setPersonAdmin(id: number, on: boolean) {
  if (!on) {
    const admins = allPeople().filter((row) => row.isHost);
    if (admins.length <= 1 && admins.some((row) => row.id === id)) {
      throw fail("Keep at least one house admin", 400);
    }
  }
  const result = getDb().prepare("UPDATE guests SET is_host = ? WHERE id = ?").run(on ? 1 : 0, id);
  if (!result.changes) throw fail("Person not found", 404);
  return { people: listAdminPeople() };
}

export function loginPerson(id: number, pin: string) {
  const code = digit(pin);
  const row = getDb()
    .prepare(
      `SELECT id, display_name AS displayName, pin, failed_attempts AS failedAttempts, locked, is_host AS isHost,
              last_seen_at AS lastSeenAt
       FROM guests WHERE id = ?`,
    )
    .get(id) as GuestPinRow | undefined;
  if (!row || !row.pin) throw fail("Pick your name", 400);
  if (row.locked) throw fail("Locked. Ask the admin to unlock you.", 403);
  if (row.pin !== code) {
    const next = row.failedAttempts + 1;
    const locked = next >= 2 ? 1 : 0;
    getDb().prepare("UPDATE guests SET failed_attempts = ?, locked = ? WHERE id = ?").run(next, locked, row.id);
    if (locked) throw fail("Locked. Ask the admin to unlock you.", 403);
    throw fail("Wrong code. One try left.", 403);
  }
  getDb().prepare("UPDATE guests SET failed_attempts = 0, locked = 0 WHERE id = ?").run(row.id);
  return { id: row.id, displayName: row.displayName, isHost: Boolean(row.isHost) };
}

export function setPersonAllergies(id: number, names: string[]) {
  setAllergies(id, names);
  return { people: listAdminPeople() };
}

export function setPersonEatStyle(id: number, style?: string, note?: string) {
  setEatStyle(id, style, note);
  return { people: listAdminPeople() };
}
