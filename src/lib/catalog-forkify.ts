import fs from "fs";
import path from "path";

import { getDb } from "@/lib/db";
import { addPublicMeal } from "@/lib/feeds";
import {
  feedForPublisher,
  FORKIFY_PEOPLE,
  FORKIFY_QUERIES,
  ForkifyLimitError,
  getForkifyRecipe,
  searchForkify,
  type ForkifyHit,
} from "@/lib/providers/forkify";

function runtimeFile(name: string) {
  return path.join(process.cwd(), "data", "runtime", name);
}

function loadJson<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(runtimeFile(name), "utf8")) as T;
  } catch {
    return fallback;
  }
}

function saveJson(name: string, data: unknown) {
  const file = runtimeFile(name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
}

function existingTitles() {
  return new Set((getDb().prepare("SELECT lower(title) AS t FROM recipes").all() as { t: string }[]).map((row) => row.t));
}

function peopleFirst(a: ForkifyHit, b: ForkifyHit) {
  const ap = FORKIFY_PEOPLE[a.publisher.trim().toLowerCase()] ? 0 : 1;
  const bp = FORKIFY_PEOPLE[b.publisher.trim().toLowerCase()] ? 0 : 1;
  return ap - bp || a.title.localeCompare(b.title);
}

export async function importForkifyCatalog() {
  const hitMap = new Map<string, ForkifyHit>(Object.entries(loadJson<Record<string, ForkifyHit>>("forkify-hits.json", {})));
  const done = new Set(loadJson<string[]>("forkify-ids.json", []));
  const pause = loadJson<{ at?: number }>("forkify-pause.json", {});
  if (pause.at && Date.now() - pause.at < 50 * 60 * 1000) {
    return { added: 0, scanned: hitMap.size, complete: false };
  }
  const have = existingTitles();
  let added = 0;
  let complete = false;
  try {
    if (hitMap.size < 400) {
      for (const query of FORKIFY_QUERIES) {
        const rows = await searchForkify(query);
        for (const row of rows) hitMap.set(row.id, row);
        if (hitMap.size % 80 === 0) saveJson("forkify-hits.json", Object.fromEntries(hitMap));
      }
      saveJson("forkify-hits.json", Object.fromEntries(hitMap));
    }
    const todo = [...hitMap.values()]
      .filter((hit) => hit.title && !done.has(hit.id) && !have.has(hit.title.toLowerCase()))
      .sort(peopleFirst);
    for (const hit of todo) {
      const meal = await getForkifyRecipe(hit.id);
      done.add(hit.id);
      if (meal && !have.has(meal.title.toLowerCase())) {
        const result = addPublicMeal(meal, feedForPublisher(hit.publisher || meal.publisher), false);
        have.add(meal.title.toLowerCase());
        if (result.added) added += 1;
      }
      if (done.size % 20 === 0) saveJson("forkify-ids.json", [...done]);
    }
    complete = true;
  } catch (error) {
    if (!(error instanceof ForkifyLimitError)) throw error;
    saveJson("forkify-pause.json", { at: Date.now() });
    console.log("Forkify paused on rate limit");
  }
  saveJson("forkify-hits.json", Object.fromEntries(hitMap));
  saveJson("forkify-ids.json", [...done]);
  console.log(`Forkify catalog: ${added} recipes from ${hitMap.size} public dishes`);
  return { added, scanned: hitMap.size, complete };
}
