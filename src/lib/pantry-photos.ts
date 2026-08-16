import fs from "fs";
import path from "path";
import { getDb } from "@/lib/db";

export type SnapshotPhoto = { id: number; url: string };

function photoDir() {
  return process.env.PANTRY_PHOTO_DIR || path.join(process.cwd(), "data", "pantry-photos");
}

function extFor(type: string) {
  if (type.includes("png")) return "png";
  if (type.includes("webp")) return "webp";
  return "jpg";
}

export function photosFor(ids: number[]) {
  const map = new Map<number, SnapshotPhoto[]>();
  if (!ids.length) return map;
  const placeholders = ids.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT id, snapshot_id AS snapshotId FROM pantry_snapshot_photos WHERE snapshot_id IN (${placeholders}) ORDER BY id`)
    .all(...ids) as { id: number; snapshotId: number }[];
  for (const row of rows) {
    const list = map.get(row.snapshotId) || [];
    list.push({ id: row.id, url: `/api/pantry/photos/${row.id}` });
    map.set(row.snapshotId, list);
  }
  return map;
}

export function saveSnapshotPhotos(snapshotId: number, files: { bytes: Buffer; type: string }[]) {
  if (!files.length) return;
  const dir = photoDir();
  fs.mkdirSync(dir, { recursive: true });
  const db = getDb();
  const insert = db.prepare("INSERT INTO pantry_snapshot_photos (snapshot_id, file_name) VALUES (?, ?)");
  files.slice(0, 8).forEach((file, i) => {
    const name = `${snapshotId}-${i}.${extFor(file.type)}`;
    fs.writeFileSync(path.join(dir, name), file.bytes);
    insert.run(snapshotId, name);
  });
}

export function deleteSnapshotPhotoFiles(ids: number[]) {
  if (!ids.length) return;
  const placeholders = ids.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT file_name AS fileName FROM pantry_snapshot_photos WHERE snapshot_id IN (${placeholders})`)
    .all(...ids) as { fileName: string }[];
  const dir = photoDir();
  for (const row of rows) {
    const file = path.join(dir, path.basename(row.fileName));
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  getDb().prepare(`DELETE FROM pantry_snapshot_photos WHERE snapshot_id IN (${placeholders})`).run(...ids);
}

export function readSnapshotPhoto(id: number) {
  const row = getDb()
    .prepare("SELECT file_name AS fileName FROM pantry_snapshot_photos WHERE id = ?")
    .get(id) as { fileName: string } | undefined;
  if (!row) return null;
  const file = path.join(photoDir(), path.basename(row.fileName));
  if (!fs.existsSync(file)) return null;
  const ext = path.extname(row.fileName).slice(1);
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return { bytes: fs.readFileSync(file), mime };
}
