import fs from "fs";
import path from "path";
import { getDb } from "@/lib/db";
import { asSuggestKind, tidySuggestName, type SuggestKind } from "@/lib/house-suggest";
import { parseSourceSuggestion } from "@/lib/source-parse";

export type HouseSuggestion = {
  id: number;
  guestId: number;
  by: string;
  kind: SuggestKind;
  name: string;
  url: string;
  imageUrl: string | null;
  status: "open" | "added" | "skipped";
  createdAt: string;
};

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function photoDir() {
  return process.env.SUGGESTION_PHOTO_DIR || path.join(process.cwd(), "data", "suggestion-photos");
}

function extFor(type: string) {
  if (type.includes("png")) return "png";
  if (type.includes("webp")) return "webp";
  return "jpg";
}

function looksLikeUrl(raw: string) {
  return /^(https?:\/\/|www\.|youtube\.|youtu\.be|instagram\.|instagr\.)/i.test(raw.trim());
}

function splitName(kind: SuggestKind, raw: string) {
  const text = tidySuggestName(raw);
  if (!text) throw fail("Type a name", 400);
  if (kind === "youtube" || kind === "instagram") {
    try {
      const parsed = parseSourceSuggestion(text);
      return { name: parsed.name, url: parsed.url };
    } catch (error) {
      if (looksLikeUrl(text)) throw error;
    }
  }
  return { name: text, url: "" };
}

function asRow(row: {
  id: number;
  guestId: number;
  by: string;
  kind: SuggestKind;
  name: string;
  url: string;
  imageName: string;
  status: "open" | "added" | "skipped";
  createdAt: string;
}): HouseSuggestion {
  return {
    id: row.id,
    guestId: row.guestId,
    by: row.by,
    kind: row.kind,
    name: row.name,
    url: row.url,
    imageUrl: row.imageName ? `/api/suggestions/photos/${row.id}` : null,
    status: row.status,
    createdAt: row.createdAt,
  };
}

export function listHouseSuggestions(kind?: SuggestKind | "") {
  const rows = getDb()
    .prepare(
      `SELECT s.id, s.guest_id AS guestId, g.display_name AS by, s.kind, s.name, s.url,
              s.image_name AS imageName, s.status, s.created_at AS createdAt
       FROM house_suggestions s
       JOIN guests g ON g.id = s.guest_id
       WHERE s.status = 'open' AND (? = '' OR s.kind = ?)
       ORDER BY s.id DESC`,
    )
    .all(kind || "", kind || "") as {
    id: number;
    guestId: number;
    by: string;
    kind: SuggestKind;
    name: string;
    url: string;
    imageName: string;
    status: "open" | "added" | "skipped";
    createdAt: string;
  }[];
  return rows.map(asRow);
}

export function addHouseSuggestion(
  guestId: number,
  rawKind: string,
  rawName: string,
  image?: { bytes: Buffer; type: string },
) {
  const kind = asSuggestKind(rawKind);
  if (!kind) throw fail("Pick YouTube, a chef, Instagram, or a recipe", 400);
  if (image && kind !== "recipe") throw fail("Photos are only for a recipe suggestion", 400);
  const { name, url } = splitName(kind, rawName || (image ? "Suggest this recipe" : ""));
  const db = getDb();
  if (kind === "recipe") {
    const have = db.prepare("SELECT title FROM recipes WHERE active = 1 AND lower(title) = lower(?)").get(name) as
      | { title: string }
      | undefined;
    if (have) throw fail(`The house already has ${have.title}`, 409);
  }
  const open = db
    .prepare("SELECT id FROM house_suggestions WHERE status = 'open' AND kind = ? AND lower(name) = lower(?)")
    .get(kind, name) as { id: number } | undefined;
  if (open) throw fail("That is already on the suggestions list", 409);
  const result = db
    .prepare("INSERT INTO house_suggestions (guest_id, kind, name, url, image_name) VALUES (?, ?, ?, ?, '')")
    .run(guestId, kind, name, url);
  const id = Number(result.lastInsertRowid);
  if (image) {
    const dir = photoDir();
    fs.mkdirSync(dir, { recursive: true });
    const file = `${id}.${extFor(image.type)}`;
    fs.writeFileSync(path.join(dir, file), image.bytes);
    db.prepare("UPDATE house_suggestions SET image_name = ? WHERE id = ?").run(file, id);
  }
  return listHouseSuggestions();
}

export function getOpenSuggestion(id: number) {
  const row = getDb()
    .prepare(
      `SELECT s.id, s.guest_id AS guestId, g.display_name AS by, s.kind, s.name, s.url,
              s.image_name AS imageName, s.status, s.created_at AS createdAt
       FROM house_suggestions s
       JOIN guests g ON g.id = s.guest_id
       WHERE s.id = ? AND s.status = 'open'`,
    )
    .get(id) as
    | {
        id: number;
        guestId: number;
        by: string;
        kind: SuggestKind;
        name: string;
        url: string;
        imageName: string;
        status: "open" | "added" | "skipped";
        createdAt: string;
      }
    | undefined;
  return row ? asRow(row) : null;
}

export function setSuggestionStatus(id: number, status: "added" | "skipped") {
  getDb().prepare("UPDATE house_suggestions SET status = ? WHERE id = ?").run(status, id);
  return listHouseSuggestions();
}

export function readSuggestionPhoto(id: number) {
  const row = getDb()
    .prepare("SELECT image_name AS imageName FROM house_suggestions WHERE id = ?")
    .get(id) as { imageName: string } | undefined;
  if (!row?.imageName) return null;
  const file = path.join(photoDir(), path.basename(row.imageName));
  if (!fs.existsSync(file)) return null;
  const ext = path.extname(row.imageName).slice(1);
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return { bytes: fs.readFileSync(file), mime };
}
