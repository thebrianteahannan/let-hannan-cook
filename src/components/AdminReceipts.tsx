"use client";

import { DragEvent, FormEvent, useEffect, useState } from "react";
import { preparePantryPhotos } from "@/lib/photo-prep";
import { formatShopMoney } from "@/lib/shop-prices";

type Line = { name: string; price: number; quantity: number; unit: string };
type Saved = { id: number; store: string; boughtAt: string; pantry: boolean; prices: boolean; itemCount: number; total: number };

export function AdminReceipts() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dropOn, setDropOn] = useState(false);
  const [pantry, setPantry] = useState(true);
  const [prices, setPrices] = useState(true);
  const [store, setStore] = useState("");
  const [boughtAt, setBoughtAt] = useState("");
  const [items, setItems] = useState<Line[]>([]);
  const [provider, setProvider] = useState("");
  const [paste, setPaste] = useState("");
  const [receipts, setReceipts] = useState<Saved[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/cook/receipts");
    if (!res.ok) return;
    const data = await res.json();
    setReceipts(data.receipts || []);
  }

  useEffect(() => {
    void load();
  }, []);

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
    setBusy("Reading the order…");
    try {
      const form = new FormData();
      if (files.length) {
        const prepared = await preparePantryPhotos(files);
        for (const file of prepared.photos) form.append("photos", file);
      }
      if (paste.trim()) form.append("text", paste.trim());
      const res = await fetch("/api/cook/receipts/identify", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not read order");
      const nextStore = data.store || "";
      setStore(nextStore);
      setBoughtAt(data.date || new Date().toISOString().slice(0, 10));
      setItems(data.items || []);
      setProvider(data.provider || "");
      if (/doordash/i.test(nextStore)) setPantry(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read order");
    } finally {
      setBusy("");
    }
  }

  async function save() {
    setError("");
    setBusy("Saving receipt…");
    try {
      const res = await fetch("/api/cook/receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ store, boughtAt, pantry, prices, source: provider, items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save receipt");
      setReceipts(data.receipts || []);
      setItems([]);
      setFiles([]);
      setPreviews([]);
      setPaste("");
      setStore("");
      setProvider("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save receipt");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="rounded-2xl border border-rule bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">Receipts & orders</p>
      <p className="mt-1 text-sm text-muted">
        Paper grocery receipts, or a past Target, Walmart, or DoorDash order. Photo the screen or paste the order. We save prices for Shopping. Add to my pantry splits cold food onto Fridge and shelf food onto Pantry — leftovers stay, no new fridge photo. Uncheck pantry for old orders or DoorDash meals you are not stocking.
      </p>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={pantry} onChange={(e) => setPantry(e.target.checked)} />
          Add to fridge and pantry
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={prices} onChange={(e) => setPrices(e.target.checked)} />
          Save prices
        </label>
      </div>
      <form onSubmit={(e) => void readReceipt(e)} className="mt-3 space-y-3">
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
              <img key={src} src={src} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
            ))}
          </div>
        ) : null}
        <textarea
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          placeholder="Or paste a Target, Walmart, or DoorDash order"
          rows={4}
          className="w-full rounded-xl border border-rule bg-cream px-3 py-2 text-sm"
        />
        <button type="submit" disabled={Boolean(busy) || (!files.length && !paste.trim())} className="h-12 w-full rounded-xl bg-olive font-semibold text-white disabled:opacity-50">
          Read order
        </button>
      </form>
      {items.length ? (
        <div className="mt-4">
          <div className="flex gap-2">
            <input value={store} onChange={(e) => setStore(e.target.value)} placeholder="Store" className="h-10 min-w-0 flex-1 rounded-xl border border-rule bg-cream px-3 text-sm" />
            <input type="date" value={boughtAt} onChange={(e) => setBoughtAt(e.target.value)} className="h-10 rounded-xl border border-rule bg-cream px-2 text-sm" />
          </div>
          {provider ? <p className="mt-2 text-xs text-muted">{provider}</p> : null}
          <ul className="mt-2 divide-y divide-rule rounded-xl border border-rule bg-cream">
            {items.map((row, i) => (
              <li key={`${row.name}-${i}`} className="flex items-center gap-2 px-2 py-1.5">
                <input
                  value={row.name}
                  onChange={(e) => setItems(items.map((item, n) => (n === i ? { ...item, name: e.target.value } : item)))}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-rule bg-card px-2 text-sm capitalize"
                />
                <input
                  value={row.price}
                  onChange={(e) => setItems(items.map((item, n) => (n === i ? { ...item, price: Number(e.target.value) || 0 } : item)))}
                  inputMode="decimal"
                  className="h-9 w-20 rounded-lg border border-rule bg-card px-2 text-right text-sm"
                />
                <button type="button" onClick={() => setItems(items.filter((_, n) => n !== i))} className="text-xs font-semibold text-pass">
                  ×
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => void save()} disabled={Boolean(busy) || (!pantry && !prices)} className="mt-3 h-12 w-full rounded-xl bg-terracotta font-semibold text-white disabled:opacity-50">
            Save order
          </button>
        </div>
      ) : null}
      {receipts.length ? (
        <ul className="mt-4 divide-y divide-rule text-sm">
          {receipts.map((row) => (
            <li key={row.id} className="py-2">
              <p className="font-semibold">{row.store || "Store"} · {row.boughtAt}</p>
              <p className="text-xs text-muted">
                {row.itemCount} items · {formatShopMoney(row.total)}
                {row.pantry ? " · pantry" : ""}
                {row.prices ? " · prices" : ""}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      {busy ? <p className="mt-3 text-sm text-olive">{busy}</p> : null}
      {error ? <p className="mt-3 text-sm text-pass">{error}</p> : null}
    </section>
  );
}
