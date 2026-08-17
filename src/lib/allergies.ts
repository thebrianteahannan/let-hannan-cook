import { recipeAllergy, tidyAllergy, type AllergyHit, type AllergyPerson } from "@/lib/allergy-names";
import { getDb } from "@/lib/db";
import { justMineKitchen, listKitchens } from "@/lib/household";

export { recipeAllergy, tidyAllergy };
export type { AllergyHit };

export function allergiesByGuest() {
  const rows = getDb().prepare("SELECT guest_id AS id, name FROM guest_allergies ORDER BY name").all() as { id: number; name: string }[];
  const map = new Map<number, string[]>();
  for (const row of rows) {
    const list = map.get(row.id) || [];
    list.push(row.name);
    map.set(row.id, list);
  }
  return map;
}

export function setAllergies(guestId: number, rawNames: string[]) {
  const names = [...new Set(rawNames.map(tidyAllergy).filter(Boolean))].slice(0, 20);
  const db = getDb();
  const guest = db.prepare("SELECT id FROM guests WHERE id = ?").get(guestId);
  if (!guest) {
    const err = new Error("Person not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  db.prepare("DELETE FROM guest_allergies WHERE guest_id = ?").run(guestId);
  const insert = db.prepare("INSERT INTO guest_allergies (guest_id, name) VALUES (?, ?)");
  for (const name of names) insert.run(guestId, name);
  return names;
}

export function setEatingOn(id: number, on: boolean) {
  const result = getDb().prepare("UPDATE guests SET eating_on = ? WHERE id = ?").run(on ? 1 : 0, id);
  if (!result.changes) {
    const err = new Error("Person not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  return listKitchens();
}

export function presentAllergies(viewerId?: number): AllergyPerson[] {
  const byGuest = allergiesByGuest();
  const mine = justMineKitchen(viewerId);
  return listKitchens()
    .filter((k) => k.eatingOn)
    .filter((k) => !mine || k.id === viewerId)
    .map((k) => ({ id: k.id, displayName: k.displayName, names: byGuest.get(k.id) || [] }))
    .filter((row) => row.names.length);
}

export function recipeAllergyNow(title: string, ingredients: string[], viewerId?: number): AllergyHit | null {
  return recipeAllergy(title, ingredients, presentAllergies(viewerId));
}
