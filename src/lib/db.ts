import fs from "fs";
import path from "path";
import { openSqlite, type Db } from "@/lib/sqlite";
import { seedIfEmpty } from "@/lib/seed";

type GlobalDb = typeof globalThis & { __lhcDbV2?: Db; __lhcEnrich?: boolean };

function dbFile() {
  return process.env.DATABASE_PATH || path.join(process.cwd(), "data", "app.db");
}

function migrationsDir() {
  return process.env.MIGRATIONS_DIR || path.join(process.cwd(), "data", "migrations");
}

function migrate(db: Db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY
    );
  `);
  const dir = migrationsDir();
  if (!fs.existsSync(dir)) return;
  const applied = new Set(
    (db.prepare("SELECT name FROM schema_migrations").all() as { name: string }[]).map((r) => r.name),
  );
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (applied.has(name)) continue;
    db.exec(fs.readFileSync(path.join(dir, name), "utf8"));
    db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(name);
  }
}

function ensureOpenWeek(db: Db) {
  const open = db.prepare("SELECT id FROM weeks WHERE status IN ('open', 'locked') ORDER BY id DESC LIMIT 1").get();
  if (open) return;
  const today = new Date().toISOString().slice(0, 10);
  db.prepare("INSERT INTO weeks (starts_on, status) VALUES (?, 'open')").run(today);
}

export function getDb() {
  const g = globalThis as GlobalDb;
  if (g.__lhcDbV2) return g.__lhcDbV2;
  const file = dbFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = openSqlite(file);
  migrate(db);
  seedIfEmpty(db);
  ensureOpenWeek(db);
  g.__lhcDbV2 = db;
  if (!g.__lhcEnrich) {
    g.__lhcEnrich = true;
    setTimeout(() => {
      import("@/lib/catalog-sync")
        .then((m) => m.syncPublicCatalog())
        .catch((error) => console.error(error));
      import("@/lib/desserts")
        .then((m) => m.ensureDesserts())
        .catch((error) => console.error(error));
      import("@/lib/sauces")
        .then((m) => m.ensureSauces())
        .catch((error) => console.error(error));
      import("@/lib/sauce-recipes")
        .then((m) => m.ensureHouseSauceRecipes())
        .catch((error) => console.error(error));
      import("@/lib/dessert-recipes")
        .then((m) => m.ensureDessertRecipes())
        .catch((error) => console.error(error));
      import("@/lib/enrich")
        .then((m) => m.enrichMissingImages())
        .catch((error) => console.error(error));
    }, 400);
  }
  return db;
}

export function currentWeek() {
  const db = getDb();
  const week = db
    .prepare("SELECT id, starts_on AS startsOn, status FROM weeks WHERE status IN ('open', 'locked') ORDER BY id DESC LIMIT 1")
    .get() as { id: number; startsOn: string; status: "open" | "locked" } | undefined;
  if (!week) throw new Error("No open week");
  return week;
}
