import { getDb } from "@/lib/db";
import { tidyEatNote, tidyEatStyle } from "@/lib/eat-style";
import { justMineKitchen, listKitchens } from "@/lib/household";

export type EaterStyle = {
  id: number;
  displayName: string;
  eatStyle: string;
  eatNote: string;
};

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

export function eatStyleByGuest() {
  const rows = getDb()
    .prepare("SELECT id, eat_style AS eatStyle, eat_note AS eatNote FROM guests")
    .all() as { id: number; eatStyle: string; eatNote: string }[];
  return new Map(rows.map((row) => [row.id, { eatStyle: row.eatStyle || "", eatNote: row.eatNote || "" }]));
}

export function presentEaters(viewerId?: number): EaterStyle[] {
  const styles = eatStyleByGuest();
  const mine = justMineKitchen(viewerId);
  return listKitchens()
    .filter((row) => row.eatingOn)
    .filter((row) => !mine || row.id === viewerId)
    .map((row) => {
      const cur = styles.get(row.id);
      return {
        id: row.id,
        displayName: row.displayName,
        eatStyle: cur?.eatStyle || "",
        eatNote: cur?.eatNote || "",
      };
    });
}

export function setEatStyle(guestId: number, style?: string, note?: string) {
  const db = getDb();
  const row = db.prepare("SELECT eat_style AS eatStyle, eat_note AS eatNote FROM guests WHERE id = ?").get(guestId) as
    | { eatStyle: string; eatNote: string }
    | undefined;
  if (!row) throw fail("Person not found", 404);
  const eatStyle = style !== undefined ? tidyEatStyle(style) : row.eatStyle || "";
  const eatNote = note !== undefined ? tidyEatNote(note) : row.eatNote || "";
  db.prepare("UPDATE guests SET eat_style = ?, eat_note = ? WHERE id = ?").run(eatStyle, eatNote, guestId);
  return { eatStyle, eatNote };
}
