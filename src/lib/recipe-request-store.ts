import fs from "fs";
import path from "path";
import { getDb } from "@/lib/db";
import { requestLabel, tidyRequestTitle } from "@/lib/recipe-request";

export type RecipeRequestRow = {
  id: number;
  guestId: number;
  by: string;
  title: string;
  label: string;
  imageUrl: string | null;
  status: "open" | "done";
  createdAt: string;
};

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function photoDir() {
  return process.env.RECIPE_REQUEST_PHOTO_DIR || path.join(process.cwd(), "data", "recipe-request-photos");
}

function extFor(type: string) {
  if (type.includes("png")) return "png";
  if (type.includes("webp")) return "webp";
  return "jpg";
}

function asRow(row: {
  id: number;
  guestId: number;
  by: string;
  title: string;
  imageName: string;
  status: "open" | "done";
  createdAt: string;
}): RecipeRequestRow {
  return {
    id: row.id,
    guestId: row.guestId,
    by: row.by,
    title: row.title,
    label: requestLabel(row.title, Boolean(row.imageName)),
    imageUrl: row.imageName ? `/api/recipes/requests/photos/${row.id}` : null,
    status: row.status,
    createdAt: row.createdAt,
  };
}

export function listRecipeRequests(status: "open" | "done" | "all" = "open") {
  const rows = getDb()
    .prepare(
      `SELECT r.id, r.guest_id AS guestId, g.display_name AS by, r.title,
              r.image_name AS imageName, r.status, r.created_at AS createdAt
       FROM recipe_requests r
       JOIN guests g ON g.id = r.guest_id
       WHERE (? = 'all' OR r.status = ?)
       ORDER BY r.id DESC`,
    )
    .all(status, status) as {
    id: number;
    guestId: number;
    by: string;
    title: string;
    imageName: string;
    status: "open" | "done";
    createdAt: string;
  }[];
  return rows.map(asRow);
}

export function addRecipeRequest(guestId: number, rawTitle: string, image?: { bytes: Buffer; type: string }) {
  const title = tidyRequestTitle(rawTitle);
  if (!title && !image) throw fail("Type a recipe name", 400);
  const db = getDb();
  if (title) {
    const have = db.prepare("SELECT title FROM recipes WHERE active = 1 AND lower(title) = lower(?)").get(title) as
      | { title: string }
      | undefined;
    if (have) throw fail(`The house already has ${have.title}`, 409);
    const open = db
      .prepare("SELECT id FROM recipe_requests WHERE status = 'open' AND title != '' AND lower(title) = lower(?)")
      .get(title) as { id: number } | undefined;
    if (open) throw fail("That recipe is already requested", 409);
  }
  const result = db.prepare("INSERT INTO recipe_requests (guest_id, title, image_name) VALUES (?, ?, '')").run(guestId, title);
  const id = Number(result.lastInsertRowid);
  if (image) {
    const dir = photoDir();
    fs.mkdirSync(dir, { recursive: true });
    const name = `${id}.${extFor(image.type)}`;
    fs.writeFileSync(path.join(dir, name), image.bytes);
    db.prepare("UPDATE recipe_requests SET image_name = ? WHERE id = ?").run(name, id);
  }
  return listRecipeRequests();
}

export function closeRecipeRequest(id: number, guestId: number, canCloseAny: boolean) {
  const row = getDb()
    .prepare("SELECT id, guest_id AS guestId FROM recipe_requests WHERE id = ? AND status = 'open'")
    .get(id) as { id: number; guestId: number } | undefined;
  if (!row) throw fail("Request not found", 404);
  if (!canCloseAny && row.guestId !== guestId) throw fail("Only a house admin can clear someone else's request", 403);
  getDb().prepare("UPDATE recipe_requests SET status = 'done' WHERE id = ?").run(id);
  return listRecipeRequests();
}

export function readRequestPhoto(id: number) {
  const row = getDb()
    .prepare("SELECT image_name AS imageName FROM recipe_requests WHERE id = ?")
    .get(id) as { imageName: string } | undefined;
  if (!row?.imageName) return null;
  const file = path.join(photoDir(), path.basename(row.imageName));
  if (!fs.existsSync(file)) return null;
  const ext = path.extname(row.imageName).slice(1);
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return { bytes: fs.readFileSync(file), mime };
}
