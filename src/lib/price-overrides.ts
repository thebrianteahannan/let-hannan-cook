import { getDb } from "@/lib/db";
import { setHousePrices } from "@/lib/shop-prices";

export type PriceOverride = { name: string; price: number };

function fail(message: string, status: number) {
  const err = new Error(message);
  (err as Error & { status: number }).status = status;
  return err;
}

function keyName(raw: string) {
  return raw.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim().slice(0, 64);
}

let ready = false;

function rows(): PriceOverride[] {
  return getDb().prepare("SELECT name, price FROM price_overrides ORDER BY name").all() as PriceOverride[];
}

export function ensureHousePrices() {
  if (ready) return;
  setHousePrices(rows());
  ready = true;
}

export function listOverrides() {
  ensureHousePrices();
  return rows();
}

export function setOverride(name: string, price: number) {
  const key = keyName(name);
  if (!key) throw fail("Name the item", 400);
  if (!(price > 0) || price > 200) throw fail("Price should be between $0.01 and $200", 400);
  getDb()
    .prepare("INSERT INTO price_overrides (name, price, created_at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET price = excluded.price")
    .run(key, Math.round(price * 100) / 100, new Date().toISOString());
  ready = false;
  ensureHousePrices();
  return listOverrides();
}

export function clearOverride(name: string) {
  const key = keyName(name);
  if (!key) throw fail("Name the item", 400);
  getDb().prepare("DELETE FROM price_overrides WHERE name = ?").run(key);
  ready = false;
  ensureHousePrices();
  return listOverrides();
}
