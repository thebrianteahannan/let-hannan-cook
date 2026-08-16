"use client";

import { KeyboardEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PantryCapture } from "@/components/PantryCapture";
import { PantryReceipt } from "@/components/PantryReceipt";
import { HouseholdBar } from "@/components/HouseholdBar";
import { PageLoading } from "@/components/PageLoading";
import { PantryLookup } from "@/components/PantryLookup";
import { PantrySnapshots, type PantrySnap } from "@/components/PantrySnapshots";
import { PantryStaleNotice } from "@/components/PantryStaleNotice";
import { latestFoodCreatedAt } from "@/lib/pantry-fresh";

type Tab = "fridge" | "pantry" | "spices" | "garden";
type SnapKind = "fridge" | "pantry" | "spice" | "garden";

export default function PantryPage() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<string[]>([]);
  const [spiceCatalog, setSpiceCatalog] = useState<string[]>([]);
  const [gardenCatalog, setGardenCatalog] = useState<string[]>([]);
  const [fridgeSnaps, setFridgeSnaps] = useState<PantrySnap[]>([]);
  const [pantrySnaps, setPantrySnaps] = useState<PantrySnap[]>([]);
  const [spiceSnaps, setSpiceSnaps] = useState<PantrySnap[]>([]);
  const [gardenSnaps, setGardenSnaps] = useState<PantrySnap[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [highlight, setHighlight] = useState(-1);
  const [picked, setPicked] = useState<number[]>([]);
  const [tab, setTab] = useState<Tab>("fridge");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editItems, setEditItems] = useState<string[]>([]);
  const [editDraft, setEditDraft] = useState("");
  const [guestId, setGuestId] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    void Promise.all([
      fetch("/api/me").then((res) => (res.ok ? res.json() : { guest: null })),
      fetch("/api/pantry/catalog").then((res) => (res.ok ? res.json() : { items: [] })),
      fetch("/api/pantry/spices").then((res) => (res.ok ? res.json() : { catalog: [] })),
      fetch("/api/pantry/garden").then((res) => (res.ok ? res.json() : { catalog: [] })),
      fetch("/api/pantry/snapshots?kind=fridge").then((res) => (res.ok ? res.json() : { snapshots: [] })),
      fetch("/api/pantry/snapshots?kind=pantry").then((res) => (res.ok ? res.json() : { snapshots: [] })),
      fetch("/api/pantry/snapshots?kind=spice").then((res) => (res.ok ? res.json() : { snapshots: [] })),
      fetch("/api/pantry/snapshots?kind=garden").then((res) => (res.ok ? res.json() : { snapshots: [] })),
    ]).then(([meData, catData, spiceData, gardenData, fridgeData, pantryData, spiceSnapData, gardenSnapData]) => {
      const fridges = (fridgeData.snapshots || []) as PantrySnap[];
      const shelves = (pantryData.snapshots || []) as PantrySnap[];
      const spices = (spiceSnapData.snapshots || []) as PantrySnap[];
      const gardens = (gardenSnapData.snapshots || []) as PantrySnap[];
      setGuestId(meData.guest?.id ?? null);
      setCatalog(catData.items || []);
      setSpiceCatalog(spiceData.catalog || []);
      setGardenCatalog(gardenData.catalog || []);
      setFridgeSnaps(fridges);
      setPantrySnaps(shelves);
      setSpiceSnaps(spices);
      setGardenSnaps(gardens);
      setTab(fridges.length ? "fridge" : shelves.length ? "pantry" : spices.length ? "spices" : gardens.length ? "garden" : "fridge");
      setAddOpen(!fridges.length && !shelves.length && !spices.length && !gardens.length);
      setReady(true);
    });
  }, []);

  const editCatalog = tab === "spices" ? spiceCatalog : tab === "garden" ? gardenCatalog : catalog;
  const editSuggestions = useMemo(() => {
    const needle = editDraft.trim().toLowerCase();
    if (!needle) return [];
    return editCatalog
      .filter((name) => !editItems.includes(name.toLowerCase()) && name.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.toLowerCase().startsWith(needle)) - Number(a.toLowerCase().startsWith(needle)) || a.localeCompare(b))
      .slice(0, 8);
  }, [editCatalog, editDraft, editItems]);

  function switchTab(next: Tab) {
    setTab(next);
    setAddOpen(false);
    setPicked([]);
    setEditingId(null);
    setHighlight(-1);
  }

  function setSnaps(kind: SnapKind, apply: (rows: PantrySnap[]) => PantrySnap[]) {
    if (kind === "spice") setSpiceSnaps(apply);
    else if (kind === "garden") setGardenSnaps(apply);
    else if (kind === "pantry") setPantrySnaps(apply);
    else setFridgeSnaps(apply);
  }

  function tabKind(): SnapKind {
    if (tab === "spices") return "spice";
    if (tab === "garden") return "garden";
    if (tab === "pantry") return "pantry";
    return "fridge";
  }

  async function removeSnapshots(ids: number[]) {
    if (!ids.length) return;
    setError("");
    setBusy("Removing snapshots…");
    try {
      const res = await fetch("/api/pantry/snapshots", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete snapshots");
      const gone = new Set(ids);
      setSnaps(tabKind(), (rows) => rows.filter((s) => !gone.has(s.id)));
      setPicked([]);
      if (editingId && gone.has(editingId)) setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete snapshots");
    } finally {
      setBusy("");
    }
  }

  async function saveEdit() {
    if (!editingId) return;
    setError("");
    setBusy("Saving changes…");
    try {
      const res = await fetch("/api/pantry/snapshots", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingId, items: editItems }),
      });
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update snapshot");
      const snap = data.snapshot as PantrySnap;
      setSnaps(tabKind(), (rows) => rows.map((s) => (s.id === snap.id ? snap : s)));
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update snapshot");
    } finally {
      setBusy("");
    }
  }

  function onDraftKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && editSuggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h + 1) % editSuggestions.length);
    } else if (e.key === "ArrowUp" && editSuggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? editSuggestions.length - 1 : h - 1));
    } else if (e.key === "Escape") {
      setHighlight(-1);
    }
  }

  function groupsFrom(snaps: PantrySnap[], suffix: string) {
    const seen = new Set<string>();
    const groups: { label: string; items: string[]; photos: { id: number; url: string }[] }[] = [];
    for (const snap of snaps) {
      const key = String(snap.ownerId ?? snap.createdBy ?? "house");
      if (seen.has(key)) continue;
      seen.add(key);
      groups.push({
        label: snap.createdBy ? `${snap.createdBy}'s ${suffix}` : `House ${suffix}`,
        items: snap.items,
        photos: snap.photos,
      });
    }
    return groups;
  }

  function snapshotList(kind: SnapKind) {
    const snaps = kind === "spice" ? spiceSnaps : kind === "garden" ? gardenSnaps : kind === "pantry" ? pantrySnaps : fridgeSnaps;
    const meta =
      kind === "spice"
        ? { title: "My Spices", noun: "spices", empty: "No spice snapshots yet. Use the plus button to photograph the rack.", add: "Add a spice", suffix: "spices" }
        : kind === "garden"
          ? { title: "My Garden", noun: "plants", empty: "No garden snapshots yet. Use the plus button to photograph plants.", add: "Add a plant", suffix: "garden" }
          : kind === "pantry"
            ? { title: "Pantry", noun: "items", empty: "No pantry snapshots yet. Use the plus button to photograph the shelves.", add: "Add an item", suffix: "pantry" }
            : { title: "Fridge", noun: "items", empty: "No fridge snapshots yet. Use the plus button to photograph the fridge.", add: "Add an item", suffix: "fridge" };
    return (
      <PantrySnapshots
        title={meta.title}
        noun={meta.noun}
        empty={meta.empty}
        addPlaceholder={meta.add}
        snapshots={snaps}
        latest={snaps[0] || null}
        currentGroups={groupsFrom(snaps, meta.suffix)}
        picked={picked}
        setPicked={setPicked}
        editingId={editingId}
        editItems={editItems}
        setEditItems={setEditItems}
        editDraft={editDraft}
        setEditDraft={setEditDraft}
        editSuggestions={editSuggestions}
        highlight={highlight}
        setHighlight={setHighlight}
        busy={Boolean(busy)}
        onEdit={(snap) => {
          setEditingId(snap.id);
          setEditItems(snap.items);
          setEditDraft("");
        }}
        onCancelEdit={() => setEditingId(null)}
        onSaveEdit={() => void saveEdit()}
        onDelete={(ids) => void removeSnapshots(ids)}
        onDraftKey={onDraftKey}
      />
    );
  }

  const tabClass = (id: Tab) => `min-h-10 flex-1 rounded-lg px-1 text-xs font-semibold ${tab === id ? "bg-olive text-white" : "text-muted"}`;

  if (!ready) {
    return <PageLoading page="pantry" />;
  }

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">Pantry</h1>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setSearchOpen((on) => !on)}
            aria-label={searchOpen ? "Close pantry search" : "Search pantry"}
            aria-expanded={searchOpen}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${searchOpen ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => {
              setAddOpen((on) => !on);
              setSearchOpen(false);
              setPicked([]);
              setEditingId(null);
            }}
            aria-label={addOpen ? "Back to pantry lists" : "Add items"}
            aria-pressed={addOpen}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${addOpen ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>
      </div>
      <p className="mt-1 text-muted">Photograph the fridge and the pantry shelves separately. Spices and garden stay on their own lists. Available uses all of them as your items.</p>
      {ready ? <PantryStaleNotice createdAt={latestFoodCreatedAt(fridgeSnaps, guestId)} onUpdate={() => setAddOpen(true)} /> : null}
      <HouseholdBar
        key={`${fridgeSnaps[0]?.id || 0}-${pantrySnaps[0]?.id || 0}-${spiceSnaps[0]?.id || 0}-${gardenSnaps[0]?.id || 0}`}
        onChange={() => {
          void Promise.all([
            fetch("/api/pantry/snapshots?kind=fridge").then((res) => (res.ok ? res.json() : { snapshots: [] })),
            fetch("/api/pantry/snapshots?kind=pantry").then((res) => (res.ok ? res.json() : { snapshots: [] })),
            fetch("/api/pantry/snapshots?kind=spice").then((res) => (res.ok ? res.json() : { snapshots: [] })),
            fetch("/api/pantry/snapshots?kind=garden").then((res) => (res.ok ? res.json() : { snapshots: [] })),
          ]).then(([fridgeData, pantryData, spiceSnapData, gardenSnapData]) => {
            setFridgeSnaps(fridgeData.snapshots || []);
            setPantrySnaps(pantryData.snapshots || []);
            setSpiceSnaps(spiceSnapData.snapshots || []);
            setGardenSnaps(gardenSnapData.snapshots || []);
          });
        }}
      />
      {searchOpen ? <PantryLookup onClose={() => setSearchOpen(false)} /> : null}

      <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-rule bg-card p-1">
        <button type="button" onClick={() => switchTab("fridge")} className={tabClass("fridge")}>
          Fridge{fridgeSnaps.length ? ` (${fridgeSnaps.length})` : ""}
        </button>
        <button type="button" onClick={() => switchTab("pantry")} className={tabClass("pantry")}>
          Pantry{pantrySnaps.length ? ` (${pantrySnaps.length})` : ""}
        </button>
        <button type="button" onClick={() => switchTab("spices")} className={tabClass("spices")}>
          Spices{spiceSnaps.length ? ` (${spiceSnaps.length})` : ""}
        </button>
        <button type="button" onClick={() => switchTab("garden")} className={tabClass("garden")}>
          Garden{gardenSnaps.length ? ` (${gardenSnaps.length})` : ""}
        </button>
      </div>

      {addOpen || tab === "fridge" || tab === "pantry" ? (
        <PantryReceipt
          onAdded={(fridge, pantry, spice) => {
            if (fridge) setFridgeSnaps((rows) => [fridge, ...rows.filter((s) => s.id !== fridge.id)]);
            if (pantry) setPantrySnaps((rows) => [pantry, ...rows.filter((s) => s.id !== pantry.id)]);
            if (spice) setSpiceSnaps((rows) => [spice, ...rows.filter((s) => s.id !== spice.id)]);
            if (addOpen) switchTab(fridge ? "fridge" : pantry ? "pantry" : "spices");
          }}
        />
      ) : null}

      {addOpen ? (
        <>
          <PantryCapture
            kind="fridge"
            catalog={catalog}
            title="Fridge"
            hint="Milk, leftovers, produce, and anything that lives in the refrigerator."
            placeholder="Or type a fridge item"
            identifyLabel="Identify the fridge"
            saveLabel="Save fridge"
            onSaved={(snap) => {
              setFridgeSnaps((rows) => [snap, ...rows.filter((s) => s.id !== snap.id)]);
              switchTab("fridge");
            }}
          />
          <PantryCapture
            kind="pantry"
            catalog={catalog}
            title="Pantry"
            hint="Shelves and cupboards — cans, dry goods, oils. Not spices or garden plants."
            placeholder="Or type a pantry item"
            identifyLabel="Identify the pantry"
            saveLabel="Save pantry"
            onSaved={(snap) => {
              setPantrySnaps((rows) => [snap, ...rows.filter((s) => s.id !== snap.id)]);
              switchTab("pantry");
            }}
          />
          <PantryCapture
            kind="spice"
            catalog={spiceCatalog}
            title="Spices"
            hint="Photograph the spice rack. Photos stay with the snapshot, same as fridge and pantry."
            placeholder="Or type a spice you have"
            identifyLabel="Identify spices"
            saveLabel="Save spices"
            onSaved={(snap) => {
              setSpiceSnaps((rows) => [snap, ...rows.filter((s) => s.id !== snap.id)]);
              switchTab("spices");
            }}
          />
          <PantryCapture
            kind="garden"
            catalog={gardenCatalog}
            title="Garden"
            hint="Photograph herbs, vegetables, and fruit in the garden. Photos stay with the snapshot."
            placeholder="Or type a plant you have"
            identifyLabel="Identify garden plants"
            saveLabel="Save garden"
            onSaved={(snap) => {
              setGardenSnaps((rows) => [snap, ...rows.filter((s) => s.id !== snap.id)]);
              switchTab("garden");
            }}
          />
        </>
      ) : tab === "spices" ? (
        snapshotList("spice")
      ) : tab === "garden" ? (
        snapshotList("garden")
      ) : tab === "pantry" ? (
        snapshotList("pantry")
      ) : (
        snapshotList("fridge")
      )}

      {busy ? <p className="mt-4 text-sm text-olive">{busy}</p> : null}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
  );
}
