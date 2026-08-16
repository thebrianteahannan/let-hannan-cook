import { getDb } from "@/lib/db";
import { mealdbImageGuesses } from "@/lib/food-image-urls";
import { wikiFoodImage } from "@/lib/providers/wiki-image";

const UA = "LetHannanCook/1.0 (household LAN recipe app)";

async function remoteImageOk(url: string) {
  try {
    const res = await fetch(url, { cache: "no-store", headers: { "User-Agent": UA } });
    if (!res.ok) return false;
    const type = res.headers.get("content-type") || "";
    if (!type.startsWith("image/")) return false;
    const bytes = Buffer.from(await res.arrayBuffer());
    return bytes.length > 4000;
  } catch {
    return false;
  }
}

async function mealdbImage(name: string) {
  for (const url of mealdbImageGuesses(name)) {
    if (await remoteImageOk(url)) return url;
  }
  return null;
}

export async function lookupFoodImage(name: string) {
  const found = await Promise.any([
    mealdbImage(name).then((url) => url || Promise.reject(new Error("mealdb"))),
    wikiFoodImage(name).then((url) => url || Promise.reject(new Error("wiki"))),
  ]).catch(() => null);
  return found;
}

export function storedFoodImage(id: number) {
  const row = getDb().prepare("SELECT image_url AS imageUrl FROM ingredients WHERE id = ?").get(id) as { imageUrl: string } | undefined;
  return row?.imageUrl || "";
}

export async function fillFoodImages(ids: number[]) {
  const unique = [...new Set(ids.filter((id) => id > 0))];
  if (!unique.length) return;
  const placeholders = unique.map(() => "?").join(",");
  const rows = getDb()
    .prepare(`SELECT id, name, image_url AS imageUrl FROM ingredients WHERE id IN (${placeholders})`)
    .all(...unique) as { id: number; name: string; imageUrl: string }[];
  await Promise.all(
    rows
      .filter((row) => !row.imageUrl)
      .map(async (row) => {
        const url = await lookupFoodImage(row.name);
        if (url) getDb().prepare("UPDATE ingredients SET image_url = ? WHERE id = ?").run(url, row.id);
      }),
  );
}

export async function resolveFoodImage(name: string) {
  const key = name.trim().toLowerCase();
  if (!key) return "";
  const row = getDb().prepare("SELECT id, image_url AS imageUrl FROM ingredients WHERE name = ?").get(key) as { id: number; imageUrl: string } | undefined;
  if (row?.imageUrl) return row.imageUrl;
  const url = await lookupFoodImage(key);
  if (url && row) getDb().prepare("UPDATE ingredients SET image_url = ? WHERE id = ?").run(url, row.id);
  return url || "";
}

export async function enrichFoodImages(limit = 40) {
  const rows = getDb()
    .prepare("SELECT id, name FROM ingredients WHERE image_url = '' AND name NOT IN ('water', 'ice') LIMIT ?")
    .all(limit) as { id: number; name: string }[];
  if (!rows.length) return 0;
  let filled = 0;
  for (const row of rows) {
    try {
      const url = await lookupFoodImage(row.name);
      if (url) {
        getDb().prepare("UPDATE ingredients SET image_url = ? WHERE id = ?").run(url, row.id);
        filled += 1;
      }
    } catch (error) {
      console.error(`Food image lookup failed for ${row.name}`, error);
    }
  }
  console.log(`Filled ${filled} food images`);
  return filled;
}
