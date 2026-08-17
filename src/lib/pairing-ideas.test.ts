import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pairingHelps } from "./pairing-ideas";

describe("pairing ideas", () => {
  it("keeps a dish nobody here could make that pairing finishes or gets closer", () => {
    assert.equal(pairingHelps(0, [2, 4]), true);
    assert.equal(pairingHelps(1, [3, 2]), true);
  });

  it("hides a dish someone could already make or that pairing does not improve", () => {
    assert.equal(pairingHelps(0, [0, 3]), false);
    assert.equal(pairingHelps(1, [1, 4]), false);
    assert.equal(pairingHelps(2, [2, 2]), false);
  });

  it("does not treat the other kitchen's solo recipes as pairing", () => {
    assert.equal(pairingHelps(0, [5, 0]), false);
  });

  it("does not filter when only one kitchen is in the mix", () => {
    assert.equal(pairingHelps(0, [0]), true);
  });
});
