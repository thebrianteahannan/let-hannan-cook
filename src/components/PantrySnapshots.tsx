"use client";

import { FormEvent, KeyboardEvent, type ReactNode, useEffect, useState } from "react";

export type PantrySnap = {
  id: number;
  createdAt: string;
  createdBy: string;
  ownerId?: number | null;
  source: string;
  kind?: "fridge" | "pantry" | "spice" | "garden";
  items: string[];
  photos: { id: number; url: string }[];
};

function PhotoStrip({ photos, large = false }: { photos: { id: number; url: string }[]; large?: boolean }) {
  const [zoom, setZoom] = useState<string | null>(null);

  useEffect(() => {
    if (!zoom) return;
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") setZoom(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  if (!photos.length) return null;

  function openPhoto(url: string) {
    setZoom(url);
  }

  return (
    <>
      {large ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {photos.map((photo) => (
            <button key={photo.id} type="button" onClick={() => openPhoto(photo.url)} className="block overflow-hidden rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="" className="aspect-[3/4] w-full object-cover" />
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-1 flex gap-2 overflow-x-auto">
          {photos.map((photo) => (
            <button key={photo.id} type="button" onClick={() => openPhoto(photo.url)} className="shrink-0 overflow-hidden rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="" className="h-12 w-12 object-cover" />
            </button>
          ))}
        </div>
      )}
      {zoom ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 p-4" onClick={() => setZoom(null)}>
          <button
            type="button"
            aria-label="Close photo"
            onClick={() => setZoom(null)}
            className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top,0px))] grid h-10 w-10 place-items-center rounded-xl border border-rule bg-card text-ink"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="" className="max-h-[90dvh] max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      ) : null}
    </>
  );
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function PantrySnapshots({
  snapshots,
  latest,
  picked,
  setPicked,
  editingId,
  editItems,
  setEditItems,
  editDraft,
  setEditDraft,
  editSuggestions,
  highlight,
  setHighlight,
  busy,
  onEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onDraftKey,
  title = "My Items",
  noun = "items",
  empty = "No snapshots yet. Add items and save one.",
  addPlaceholder = "Add an item",
  currentGroups,
  onAdd,
  adding = false,
  lead,
}: {
  snapshots: PantrySnap[];
  latest: PantrySnap | null;
  picked: number[];
  setPicked: (ids: number[]) => void;
  editingId: number | null;
  editItems: string[];
  setEditItems: (items: string[]) => void;
  editDraft: string;
  setEditDraft: (v: string) => void;
  editSuggestions: string[];
  highlight: number;
  setHighlight: (n: number) => void;
  busy: boolean;
  onEdit: (snap: PantrySnap) => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onDelete: (ids: number[]) => void;
  onDraftKey: (e: KeyboardEvent<HTMLInputElement>) => void;
  title?: string;
  noun?: string;
  empty?: string;
  addPlaceholder?: string;
  currentGroups?: { label: string; items: string[]; photos: { id: number; url: string }[] }[];
  onAdd?: () => void;
  adding?: boolean;
  lead?: ReactNode;
}) {
  function addEditItem(e: FormEvent) {
    e.preventDefault();
    const name = (highlight >= 0 && editSuggestions[highlight] ? editSuggestions[highlight] : editDraft).trim().toLowerCase();
    if (!name || editItems.includes(name)) return;
    setEditItems([...editItems, name]);
    setEditDraft("");
    setHighlight(-1);
  }

  return (
    <section className="mt-5">
      <div className="flex items-end justify-between gap-2">
        <h2 className="font-serif text-2xl">{title}</h2>
        <div className="flex items-center gap-2">
          {snapshots.length && !adding ? (
            <>
              <button type="button" onClick={() => setPicked(picked.length === snapshots.length ? [] : snapshots.map((s) => s.id))} className="text-xs font-semibold text-olive">
                {picked.length === snapshots.length ? "Clear" : "Select all"}
              </button>
              {picked.length ? (
                <button type="button" disabled={busy} onClick={() => onDelete(picked)} className="text-xs font-semibold text-pass">
                  Delete selected ({picked.length})
                </button>
              ) : null}
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Delete all ${snapshots.length} ${noun} snapshots?`)) onDelete(snapshots.map((s) => s.id));
                }}
                className="text-xs font-semibold text-pass"
              >
                Delete all
              </button>
            </>
          ) : null}
          {onAdd ? (
            <button
              type="button"
              onClick={onAdd}
              aria-label={adding ? "Back to list" : "Add items"}
              aria-pressed={adding}
              className={`grid h-10 w-10 place-items-center rounded-xl border ${adding ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          ) : null}
        </div>
      </div>
      {lead}
      {adding ? null : !snapshots.length ? <p className="mt-3 text-sm text-muted">{empty}</p> : (
        <>
          <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-card">
            {snapshots.map((snap) => {
              const current = snap.id === latest?.id;
              return (
              <li key={snap.id} className={`relative px-3 py-2 ${current ? "bg-olive/10" : ""}`}>
                {current ? (
                  <span className="absolute right-2 top-2 rounded-full bg-olive px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Current
                  </span>
                ) : null}
                <div className={`flex items-center gap-2 ${current ? "pt-5" : ""}`}>
                  <input
                    type="checkbox"
                    checked={current || picked.includes(snap.id)}
                    disabled={current}
                    onChange={() => setPicked(picked.includes(snap.id) ? picked.filter((id) => id !== snap.id) : [...picked, snap.id])}
                    className="h-4 w-4 shrink-0"
                    aria-label={current ? `Current snapshot ${formatWhen(snap.createdAt)}` : `Select ${formatWhen(snap.createdAt)}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{formatWhen(snap.createdAt)}</p>
                    <p className="text-xs text-muted">
                      {snap.items.length} {noun}
                      {snap.photos.length ? ` · ${snap.photos.length} photo${snap.photos.length === 1 ? "" : "s"}` : ""}
                      {snap.createdBy ? ` · ${snap.createdBy}'s ${noun === "spices" ? "spices" : noun === "plants" ? "garden" : "pantry"}` : ""}
                    </p>
                    {editingId !== snap.id ? <PhotoStrip photos={snap.photos} /> : null}
                  </div>
                  <button type="button" disabled={busy} onClick={() => onEdit(snap)} className="shrink-0 text-sm font-semibold text-olive">
                    Edit
                  </button>
                  <button type="button" disabled={busy} onClick={() => onDelete([snap.id])} className="shrink-0 text-sm font-semibold text-pass">
                    Delete
                  </button>
                </div>
                {editingId === snap.id ? (
                  <div className="mt-2">
                    <div className="flex flex-wrap gap-2">
                      {editItems.map((item) => (
                        <button key={item} type="button" onClick={() => setEditItems(editItems.filter((i) => i !== item))} className="rounded-full bg-card px-3 py-1 text-sm capitalize">
                          {item} ×
                        </button>
                      ))}
                    </div>
                    <PhotoStrip photos={snap.photos} large />
                    <form onSubmit={addEditItem} className="relative mt-2 flex gap-2">
                      <input
                        value={editDraft}
                        onChange={(e) => {
                          setEditDraft(e.target.value);
                          setHighlight(-1);
                        }}
                        onKeyDown={onDraftKey}
                        placeholder={addPlaceholder}
                        autoComplete="off"
                        className="h-10 min-w-0 flex-1 rounded-xl border border-rule bg-card px-3 text-sm"
                      />
                      <button type="submit" className="h-10 rounded-xl border border-rule bg-card px-3 text-sm font-semibold">Add</button>
                    </form>
                    {editSuggestions.length ? (
                      <ul className="mt-1 overflow-hidden rounded-xl border border-rule bg-card">
                        {editSuggestions.map((name, i) => (
                          <li key={name}>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                if (!editItems.includes(name)) setEditItems([...editItems, name]);
                                setEditDraft("");
                              }}
                              className={`block w-full px-3 py-2 text-left text-sm capitalize ${i === highlight ? "bg-olive/15 text-olive" : ""}`}
                            >
                              {name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <div className="mt-2 flex gap-2">
                      <button type="button" disabled={busy || !editItems.length} onClick={onSaveEdit} className="h-10 flex-1 rounded-xl bg-olive text-sm font-semibold text-white disabled:opacity-50">
                        Save changes
                      </button>
                      <button type="button" onClick={onCancelEdit} className="h-10 flex-1 rounded-xl border border-rule bg-card text-sm font-semibold">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
              );
            })}
          </ul>
          {latest && editingId === null ? (
            <>
              {(currentGroups?.length ? currentGroups : [{ label: "", items: latest.items, photos: latest.photos }]).map((group) => (
                <div key={group.label || "current"} className="mt-3">
                  {group.label ? <p className="text-xs font-semibold uppercase tracking-wide text-olive">{group.label}</p> : null}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {group.items.map((item) => (
                      <span key={`${group.label}-${item}`} className="rounded-full bg-card px-3 py-1 text-sm capitalize">{item}</span>
                    ))}
                  </div>
                  <PhotoStrip photos={group.photos} large />
                </div>
              ))}
            </>
          ) : null}
        </>
      )}
    </section>
  );
}
