import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseReceiptJson } from "./receipt-vision";
import { paidMatch, storeIdFromLabel } from "./receipts";

describe("receipts", () => {
  it("reads store, date, and priced groceries from JSON", () => {
    const parsed = parseReceiptJson(`{
      "store": "Publix",
      "date": "2026-07-20",
      "items": [
        {"name": "whole milk", "price": 3.49},
        {"name": "TAX", "price": 1.12},
        {"name": "bananas", "price": 1.28, "quantity": 1}
      ]
    }`);
    assert.equal(parsed.store, "Publix");
    assert.equal(parsed.date, "2026-07-20");
    assert.deepEqual(
      parsed.items.map((row) => row.name),
      ["whole milk", "bananas"],
    );
    assert.equal(parsed.items[0].price, 3.49);
  });

  it("matches receipt names to recipe names", () => {
    assert.equal(paidMatch("whole milk", "milk"), true);
    assert.equal(paidMatch("ground beef", "ground beef"), true);
    assert.equal(paidMatch("olive oil", "dish soap"), false);
    assert.equal(paidMatch("egg", "eggplant"), false);
    assert.equal(paidMatch("egg", "eggs"), true);
  });

  it("maps grocer names onto the house stores", () => {
    assert.equal(storeIdFromLabel("Publix Super Market"), "publix");
    assert.equal(storeIdFromLabel("Winn-Dixie"), "winn-dixie");
    assert.equal(storeIdFromLabel("Aldi"), "aldi");
    assert.equal(storeIdFromLabel("Target"), "target");
    assert.equal(storeIdFromLabel("Walmart Supercenter"), "walmart");
    assert.equal(storeIdFromLabel("Corner bodega"), "");
  });

  it("reads a DoorDash order and skips fees", () => {
    const parsed = parseReceiptJson(`{
      "store": "DoorDash — Chipotle",
      "date": "2026-08-10",
      "items": [
        {"name": "chicken burrito", "price": 12.45},
        {"name": "chips and guacamole", "price": 4.95},
        {"name": "delivery fee", "price": 3.99},
        {"name": "dasher tip", "price": 4.00}
      ]
    }`);
    assert.equal(parsed.store, "DoorDash — Chipotle");
    assert.deepEqual(
      parsed.items.map((row) => row.name),
      ["chicken burrito", "chips and guacamole"],
    );
  });
});
