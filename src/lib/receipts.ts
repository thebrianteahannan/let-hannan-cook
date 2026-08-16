import { getDb } from "@/lib/db";
import { ensureHousePrices } from "@/lib/price-overrides";
import type { ReceiptLine } from "@/lib/receipt-vision";
import { paidMatch, storeIdFromLabel } from "@/lib/shop-prices";

export type PaidHit = { name: string; price: number; store: string; boughtAt: string };

export { paidMatch, storeIdFromLabel };

export type SavedReceipt = {
  id: number;
  store: string;
  boughtAt: string;
  pantry: boolean;
  prices: boolean;
  createdAt: string;
  itemCount: number;
  total: number;
};

let paidCache: PaidHit[] | null = null;

export function invalidatePaidPrices() {
  paidCache = null;
}

export function listPaidPrices(): PaidHit[] {
  ensureHousePrices();
  if (paidCache) return paidCache;
  paidCache = getDb()
    .prepare(
      `SELECT p.name, p.price, r.store, r.bought_at AS boughtAt
       FROM receipt_prices p
       JOIN receipts r ON r.id = p.receipt_id
       WHERE r.prices = 1
       ORDER BY r.bought_at DESC, p.id DESC
       LIMIT 800`,
    )
    .all() as PaidHit[];
  return paidCache;
}

export function findPaidHit(name: string, preferStore = "") {
  const hits = listPaidPrices().filter((row) => paidMatch(name, row.name));
  if (!hits.length) return null;
  const want = storeIdFromLabel(preferStore) || preferStore;
  if (want) {
    const same = hits.find((row) => storeIdFromLabel(row.store) === want);
    if (same) return same;
  }
  return hits[0];
}

export function listReceipts(): SavedReceipt[] {
  return (
    getDb()
      .prepare(
        `SELECT r.id, r.store, r.bought_at AS boughtAt, r.pantry, r.prices, r.created_at AS createdAt,
                COUNT(p.id) AS itemCount, COALESCE(SUM(p.price), 0) AS total
         FROM receipts r
         LEFT JOIN receipt_prices p ON p.receipt_id = r.id
         GROUP BY r.id
         ORDER BY r.created_at DESC
         LIMIT 20`,
      )
      .all() as {
        id: number;
        store: string;
        boughtAt: string;
        pantry: number;
        prices: number;
        createdAt: string;
        itemCount: number;
        total: number;
      }[]
  ).map((row) => ({
    id: row.id,
    store: row.store,
    boughtAt: row.boughtAt,
    pantry: Boolean(row.pantry),
    prices: Boolean(row.prices),
    createdAt: row.createdAt,
    itemCount: row.itemCount,
    total: row.total,
  }));
}

export function saveReceipt(input: {
  guestId: number;
  store: string;
  boughtAt: string;
  pantry: boolean;
  prices: boolean;
  source: string;
  items: ReceiptLine[];
}) {
  const items = input.items.filter((row) => row.name.trim()).slice(0, 120);
  const priced = items.filter((row) => row.price > 0);
  if (!items.length) {
    const err = new Error("Add at least one item");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  if (input.prices && !priced.length) {
    const err = new Error("Add at least one priced item");
    (err as Error & { status: number }).status = 400;
    throw err;
  }
  const db = getDb();
  const boughtAt = /^\d{4}-\d{2}-\d{2}$/.test(input.boughtAt) ? input.boughtAt : new Date().toISOString().slice(0, 10);
  const createdAt = new Date().toISOString();
  const result = db
    .prepare("INSERT INTO receipts (store, bought_at, pantry, prices, created_at, guest_id, source) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(input.store.trim().slice(0, 48), boughtAt, input.pantry ? 1 : 0, input.prices ? 1 : 0, createdAt, input.guestId, input.source.slice(0, 80));
  const id = Number(result.lastInsertRowid);
  const insert = db.prepare("INSERT INTO receipt_prices (receipt_id, name, price, quantity, unit) VALUES (?, ?, ?, ?, ?)");
  for (const row of priced) {
    insert.run(id, row.name.trim().toLowerCase(), row.price, row.quantity || 1, row.unit || "item");
  }
  invalidatePaidPrices();
  return { id, store: input.store, boughtAt, pantry: input.pantry, prices: input.prices, items };
}
