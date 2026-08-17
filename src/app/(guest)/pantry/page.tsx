"use client";

import { KeyboardEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { PantryCapture } from "@/components/PantryCapture";
import { PantryReceipt } from "@/components/PantryReceipt";
import { PantryFamilyBar, PantryFamilyWait } from "@/components/PantryFamilyBar";
import { useTogether } from "@/components/HouseholdBar";
import { PageLoading } from "@/components/PageLoading";
import { PantryLookup } from "@/components/PantryLookup";
import { PantrySnapshots, type PantrySnap } from "@/components/PantrySnapshots";
import { PantryStaleNotice } from "@/components/PantryStaleNotice";
import { loadPantryHome, readPantryCache, watchPantryCache, writePantryCache, type PantryHome } from "@/lib/pantry-cache";
import { latestFoodCreatedAt } from "@/lib/pantry-fresh";

type Tab = "fridge" | "pantry" | "spices" | "garden";
type SnapKind = "fridge" | "pantry" | "spice" | "garden";

export default function PantryPage() {
  const router = useRouter();
  const cached = useSyncExternalStore(watchPantryCache, readPantryCache, () => null);
  const [home, setHome] = useState<PantryHome | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [highlight, setHighlight] = useState(-1);
  const [picked, setPicked] = useState<number[]>([]);
  const [tab, setTab] = useState<Tab>("fridge");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editItems, setEditItems] = useState<string[]>([]);
  const [editDraft, setEditDraft] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [kitchens, setKitchens] = useState(false);
  const [together, setTogether] = useTogether();
  const [scopeBusy, setScopeBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addFocus, setAddFocus] = useState<Tab | null>(null);
  const [setupHint, setSetupHint] = useState("");
  const didInit = useRef(false);
  const loadGen = useRef(0);
  const data = home ?? cached;
  const catalog = data?.catalog || [];
  const spiceCatalog = data?.spiceCatalog || [];
  const gardenCatalog = data?.gardenCatalog || [];
  const fridgeSnaps = data?.fridge || [];
  const pantrySnaps = data?.pantry || [];
  const spiceSnaps = data?.spices || [];
  const gardenSnaps = data?.garden || [];
  const guestId = data?.guestId ?? null;

  function updateHome(apply: (cur: PantryHome) => PantryHome) {
    setHome((prev) => {
      const base = prev ?? cached;
      if (!base) return prev;
      const next = apply(base);
      writePantryCache(next);
      return next;
    });
  }

  useEffect(() => {
    const gen = ++loadGen.current;
    void loadPantryHome().then((result) => {
      if (loadGen.current !== gen) return;
      if (result === "unauthorized") {
        router.replace("/");
        return;
      }
      if (result) setHome(result);
    });
  }, [router]);

  useEffect(() => {
    if (!data || didInit.current) return;
    didInit.current = true;
    const empty = !data.fridge.length && !data.pantry.length && !data.spices.length && !data.garden.length;
    setTab(data.fridge.length ? "fridge" : data.pantry.length ? "pantry" : data.spices.length ? "spices" : data.garden.length ? "garden" : "fridge");
    setAddOpen(empty);
    if (new URLSearchParams(window.location.search).get("add") === "fridge") {
      setTab("fridge");
      setAddOpen(true);
      setAddFocus("fridge");
    }
  }, [data]);

  const editCatalog = tab === "spices" ? spiceCatalog : tab === "garden" ? gardenCatalog : catalog;
  const editSuggestions = useMemo(() => {
    const needle = editDraft.trim().toLowerCase();
    if (!needle) return [];
    return editCatalog
      .filter((name) => !editItems.includes(name.toLowerCase()) && name.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.toLowerCase().startsWith(needle)) - Number(a.toLowerCase().startsWith(needle)) || a.localeCompare(b))
      .slice(0, 8);
  }, [editCatalog, editDraft, editItems]);

  function openFridgeCapture() {
    setSearchOpen(false);
    setPicked([]);
    setEditingId(null);
    setTab("fridge");
    setAddOpen(true);
    setAddFocus("fridge");
  }

  function finishAdd(next: Tab) {
    setTab(next);
    setAddOpen(false);
    setAddFocus(null);
    setSetupHint("");
    setPicked([]);
    setEditingId(null);
  }

  function openCurrentCapture() {
    setSearchOpen(false);
    setPicked([]);
    setEditingId(null);
    setAddOpen(true);
    setAddFocus(null);
    setSetupHint("");
  }

  function tabEmpty(id: Tab) {
    if (id === "pantry") return pantrySnaps.length === 0;
    if (id === "spices") return spiceSnaps.length === 0;
    if (id === "garden") return gardenSnaps.length === 0;
    return fridgeSnaps.length === 0;
  }

  function toggleAdd() {
    if (tabEmpty(tab)) {
      setAddOpen(true);
      return;
    }
    setAddOpen((on) => !on);
    setAddFocus(null);
    setSetupHint("");
    setSearchOpen(false);
    setKitchens(false);
    setPicked([]);
    setEditingId(null);
  }

  function switchTab(next: Tab) {
    setTab(next);
    setAddOpen(tabEmpty(next));
    setAddFocus(null);
    setPicked([]);
    setEditingId(null);
    setHighlight(-1);
  }

  function addCapture() {
    const kind = addFocus === "fridge" ? "fridge" : tab;
    if (kind === "fridge") {
      return (
        <PantryCapture
          key="fridge"
          kind="fridge"
          catalog={catalog}
          hint="Milk, leftovers, produce, and anything that lives in the refrigerator."
          placeholder="Or type a fridge item"
          identifyLabel="Identify the fridge"
          saveLabel="Save fridge"
          onSaved={(snap) => {
            updateHome((cur) => ({ ...cur, fridge: [snap, ...cur.fridge.filter((s) => s.id !== snap.id)] }));
            finishAdd("fridge");
          }}
        />
      );
    }
    if (kind === "pantry") {
      return (
        <PantryCapture
          key="pantry"
          kind="pantry"
          catalog={catalog}
          hint="Shelves and cupboards — cans, dry goods, oils. Not spices or garden plants."
          placeholder="Or type a pantry item"
          identifyLabel="Identify the pantry"
          saveLabel="Save pantry"
          onSaved={(snap) => {
            updateHome((cur) => ({ ...cur, pantry: [snap, ...cur.pantry.filter((s) => s.id !== snap.id)] }));
            finishAdd("pantry");
          }}
        />
      );
    }
    if (kind === "spices") {
      return (
        <PantryCapture
          key="spice"
          kind="spice"
          catalog={spiceCatalog}
          hint="Photograph the spice rack. Photos stay with the snapshot, same as fridge and pantry."
          placeholder="Or type a spice you have"
          identifyLabel="Identify spices"
          saveLabel="Save spices"
          onSaved={(snap) => {
            updateHome((cur) => ({ ...cur, spices: [snap, ...cur.spices.filter((s) => s.id !== snap.id)] }));
            finishAdd("spices");
          }}
        />
      );
    }
    return (
      <PantryCapture
        key="garden"
        kind="garden"
        catalog={gardenCatalog}
        hint="Photograph herbs, vegetables, and fruit in the garden. Photos stay with the snapshot."
        placeholder="Or type a plant you have"
        identifyLabel="Identify garden plants"
        saveLabel="Save garden"
        onSaved={(snap) => {
          updateHome((cur) => ({ ...cur, garden: [snap, ...cur.garden.filter((s) => s.id !== snap.id)] }));
          finishAdd("garden");
        }}
      />
    );
  }

  function setSnaps(kind: SnapKind, apply: (rows: PantrySnap[]) => PantrySnap[]) {
    updateHome((cur) => {
      if (kind === "spice") return { ...cur, spices: apply(cur.spices) };
      if (kind === "garden") return { ...cur, garden: apply(cur.garden) };
      if (kind === "pantry") return { ...cur, pantry: apply(cur.pantry) };
      return { ...cur, fridge: apply(cur.fridge) };
    });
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
      const remaining = (tab === "spices" ? spiceSnaps : tab === "garden" ? gardenSnaps : tab === "pantry" ? pantrySnaps : fridgeSnaps).filter((s) => !gone.has(s.id));
      setSnaps(tabKind(), () => remaining);
      setPicked([]);
      if (editingId && gone.has(editingId)) setEditingId(null);
      if (!remaining.length) setAddOpen(true);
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
        onAdd={snaps.length ? toggleAdd : undefined}
        adding={addOpen || !snaps.length}
        lead={
          addOpen || !snaps.length ? (
            <>
              {setupHint ? <p className="mt-3 text-sm font-semibold text-olive">{setupHint}</p> : null}
              {addCapture()}
            </>
          ) : null
        }
      />
    );
  }

  const tabClass = (id: Tab) => `min-h-10 flex-1 rounded-lg px-1 text-xs font-semibold ${tab === id ? "bg-olive text-white" : "text-muted"}`;

  if (!data) {
    return <PageLoading page="pantry" />;
  }

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">My Food</h1>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => {
              setKitchens((on) => !on);
              setSearchOpen(false);
            }}
            aria-label={kitchens ? "Hide family" : together ? "Family, together" : "Family"}
            aria-pressed={kitchens}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${together ? "border-olive bg-olive text-white" : kitchens ? "border-olive bg-card text-olive" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="7.2" cy="7" r="2" />
              <circle cx="16.8" cy="7" r="2" />
              <path d="M4.6 18.5v-6.2c0-1 .8-1.8 1.8-1.8h.8" />
              <path d="M19.4 18.5v-6.2c0-1-.8-1.8-1.8-1.8h-.8" />
              <path d="M7.2 12.3h9.6" />
            </svg>
          </button>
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
        </div>
      </div>
      {fridgeSnaps.length ? (
        <PantryStaleNotice createdAt={latestFoodCreatedAt(fridgeSnaps, guestId)} onUpdate={openFridgeCapture} />
      ) : null}
      {kitchens ? (
        <PantryFamilyBar
          refresh={`${fridgeSnaps[0]?.id || 0}-${pantrySnaps[0]?.id || 0}-${spiceSnaps[0]?.id || 0}-${gardenSnaps[0]?.id || 0}`}
          home={data}
          onHome={(next, busy) => {
            loadGen.current += 1;
            setHome(next);
            setScopeBusy(busy);
          }}
          onUnauthorized={() => router.replace("/")}
          onTogether={setTogether}
        />
      ) : null}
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

      {scopeBusy ? <PantryFamilyWait /> : snapshotList(tab === "spices" ? "spice" : tab === "garden" ? "garden" : tab === "pantry" ? "pantry" : "fridge")}

      {scopeBusy || addOpen || tabEmpty(tab) ? null : tab === "fridge" || tab === "pantry" ? (
        <PantryReceipt
          photoLabel={tab === "pantry" ? "Photograph the pantry" : "Photograph the fridge"}
          onAddPhoto={openCurrentCapture}
          onAdded={(fridge, pantry, spice) => {
            updateHome((cur) => ({
              ...cur,
              fridge: fridge ? [fridge, ...cur.fridge.filter((s) => s.id !== fridge.id)] : cur.fridge,
              pantry: pantry ? [pantry, ...cur.pantry.filter((s) => s.id !== pantry.id)] : cur.pantry,
              spices: spice ? [spice, ...cur.spices.filter((s) => s.id !== spice.id)] : cur.spices,
            }));
          }}
        />
      ) : (
        <section className="mt-5">
          <button
            type="button"
            onClick={openCurrentCapture}
            className="h-10 w-full rounded-xl border border-rule bg-card text-sm font-semibold text-muted"
          >
            Add from a photo
          </button>
        </section>
      )}

      {busy ? <p className="mt-4 text-sm text-olive">{busy}</p> : null}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
  );
}
