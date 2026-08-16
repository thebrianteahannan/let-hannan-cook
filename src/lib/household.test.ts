import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { kitchenLabel, pickLatestByOwner, resolveIncludedOwners, snapshotInView } from "./household";

describe("household kitchens", () => {
  it("labels a person's pantry", () => {
    assert.equal(kitchenLabel("Vivian"), "Vivian's pantry");
    assert.equal(kitchenLabel(""), "House pantry");
  });

  it("uses only the viewer's pantry when they leave the collective", () => {
    const kitchens = [
      { id: 1, kitchenOn: true, admin: true },
      { id: 2, kitchenOn: false, admin: false },
    ];
    assert.deepEqual(resolveIncludedOwners(kitchens, 2), { ids: [2], includeHouse: false });
  });

  it("unions every kitchen that is here when the viewer is in the collective", () => {
    const kitchens = [
      { id: 1, kitchenOn: true, admin: true },
      { id: 2, kitchenOn: true, admin: false },
      { id: 3, kitchenOn: false, admin: true },
    ];
    const hit = resolveIncludedOwners(kitchens, 2);
    assert.deepEqual(hit.ids, [1, 2]);
    assert.equal(hit.includeHouse, true);
  });

  it("keeps house leftovers with the house admin, not a guest who is only visiting", () => {
    const kitchens = [
      { id: 1, kitchenOn: false, admin: true },
      { id: 2, kitchenOn: true, admin: false },
    ];
    assert.deepEqual(resolveIncludedOwners(kitchens, 2), { ids: [2], includeHouse: false });
  });

  it("still treats an admin as a normal kitchen with their own pantry", () => {
    const kitchens = [
      { id: 1, kitchenOn: true, admin: true },
      { id: 2, kitchenOn: true, admin: true },
    ];
    assert.deepEqual(resolveIncludedOwners(kitchens, 2).ids, [1, 2]);
  });

  it("takes the newest snapshot per owner", () => {
    const snaps = [
      { id: 3, ownerId: 2 },
      { id: 2, ownerId: 1 },
      { id: 1, ownerId: 2 },
    ];
    assert.deepEqual(
      pickLatestByOwner(snaps, [1, 2], true, [1, 2]).map((s) => s.id),
      [3, 2],
    );
  });

  it("hides another kitchen's snapshots when you are just on yours", () => {
    assert.equal(snapshotInView(1, [2], false, [1, 2]), false);
    assert.equal(snapshotInView(2, [2], false, [1, 2]), true);
    assert.equal(snapshotInView(null, [1, 2], true, [1, 2]), true);
  });
});
