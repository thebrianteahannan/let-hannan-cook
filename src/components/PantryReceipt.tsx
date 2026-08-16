"use client";

import { DragEvent, FormEvent, useState } from "react";
import { preparePantryPhotos } from "@/lib/photo-prep";
import type { PantrySnap } from "@/components/PantrySnapshots";

type Line = { name: string; price?: number };

export function PantryReceipt({
  onAdded,
}: {
  onAdded: (fridge: PantrySnap | null, pantry: PantrySnap | null, spice: PantrySnap | null) => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [paste, setPaste] = useState("");
  const [items, setItems] = useState<Line[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [dropOn, setDropOn] = useState(false);

  function addFiles(list: FileList | File[] | null) {
    if (!list) return;
    const incoming = Array.from(list).filter((file) => file.type.startsWith("image/"));
    if (!incoming.length) return;
    const next = [...files, ...incoming].slice(0, 4);
    setFiles(next);
    setPreviews(next.map((file) => URL.createObjectURL(file)));
  }

  function onUploadDrag(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
    if (e.type === "dragenter" || e.type === "dragover") setDropOn(true);
    if (e.type === "dragleave" && !e.currentTarget.contains(e.relatedTarget as Node)) setDropOn(false);
  }

  async function readReceipt(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    setBusy("Reading the receipt…");
    try {
      const form = new FormData();
      if (files.length) {
        const prepared = await preparePantryPhotos(files);
        for (const file of prepared.photos) form.append("photos", file);
      }
      if (paste.trim()) form.append("text", paste.trim());
      const res = await fetch("/api/pantry/receipt", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read receipt");
      setItems((data.items || []).map((row: Line) => ({ name: row.name })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read receipt");
    } finally {
      setBusy("");
    }
  }

  async function addToSnapshot() {
    setError("");
    setOk("");
    setBusy("Adding to this snapshot…");
    try {
      const res = await fetch("/api/pantry/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items.map((row) => row.name).filter(Boolean) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add to pantry");
      onAdded(data.fridge || null, data.pantry || null, data.spice || null);
      const n = (data.added?.fridge || 0) + (data.added?.pantry || 0) + (data.added?.spice || 0);
      setOk(`Added ${n} ${n === 1 ? "item" : "items"} to fridge and pantry.`);
      setItems([]);
      setFiles([]);
      setPreviews([]);
      setPaste("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add to pantry");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-rule bg-card p-3">
      <p className="text-sm font-semibold">Add a receipt to this snapshot</p>
      <p className="mt-1 text-xs text-muted">
        Just bought groceries? Photo the receipt or paste a Target, Walmart, or DoorDash order. New items join the
        current pantry — you do not re-photograph the fridge.
      </p>
      <form onSubmit={(e) => void readReceipt(e)} className="mt-3 space-y-2">
        <div className="flex gap-2">
          <label className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl bg-terracotta text-sm font-semibold text-white">
            Take photo
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addFiles(e.target.files)} />
          </label>
          <label
            onDragEnter={onUploadDrag}
            onDragOver={onUploadDrag}
            onDragLeave={onUploadDrag}
            onDrop={(e) => {
              e.preventDefault();
              setDropOn(false);
              addFiles(e.dataTransfer.files);
            }}
            className={`flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold ${
              dropOn ? "border-olive bg-olive/15 text-olive" : "border-rule bg-cream"
            }`}
          >
            {dropOn ? "Drop photos" : "Upload"}
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
          </label>
        </div>
        {previews.length ? (
          <div className="flex gap-2 overflow-x-auto">
            {previews.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
            ))}
          </div>
        ) : null}
        <textarea
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="Or paste a Target, Walmart, or DoorDash order"
          rows={3}
          className="w-full rounded-xl border border-rule bg-cream px-3 py-2 text-sm"
        />
        <button type="submit" disabled={Boolean(busy) || (!files.length && !paste.trim())} className="h-11 w-full rounded-xl bg-olive text-sm font-semibold text-white disabled:opacity-50">
          Read receipt
        </button>
      </form>
      {items.length ? (
        <div className="mt-3">
          <ul className="divide-y divide-rule rounded-xl border border-rule bg-cream">
            {items.map((row, i) => (
              <li key={`${row.name}-${i}`} className="flex items-center gap-2 px-2 py-1.5">
                <input
                  value={row.name}
                  onChange={(e) => setItems(items.map((item, n) => (n === i ? { ...item, name: e.target.value } : item)))}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-rule bg-card px-2 text-sm capitalize"
                />
                <button type="button" onClick={() => setItems(items.filter((_, n) => n !== i))} className="text-xs font-semibold text-pass">
                  ×
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => void addToSnapshot()} disabled={Boolean(busy)} className="mt-2 h-11 w-full rounded-xl bg-terracotta text-sm font-semibold text-white disabled:opacity-50">
            Add to current snapshot
          </button>
        </div>
      ) : null}
      {busy ? <p className="mt-2 text-xs text-olive">{busy}</p> : null}
      {ok ? <p className="mt-2 text-xs text-olive">{ok}</p> : null}
      {error ? <p className="mt-2 text-xs text-pass">{error}</p> : null}
    </section>
  );
}
