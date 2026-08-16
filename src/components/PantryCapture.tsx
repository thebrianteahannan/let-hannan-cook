"use client";

import { DragEvent, FormEvent, KeyboardEvent, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { preparePantryPhotos } from "@/lib/photo-prep";
import type { PantrySnap } from "@/components/PantrySnapshots";

export function PantryCapture({
  kind,
  catalog,
  title,
  hint,
  placeholder,
  identifyLabel,
  saveLabel,
  onSaved,
}: {
  kind: "fridge" | "pantry" | "spice" | "garden";
  catalog: string[];
  title: string;
  hint: string;
  placeholder: string;
  identifyLabel: string;
  saveLabel: string;
  onSaved: (snap: PantrySnap) => void;
}) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [items, setItems] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [provider, setProvider] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [looked, setLooked] = useState(false);
  const [dropOn, setDropOn] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const dismissed = useRef(new Set<string>());

  const suggestions = useMemo(() => {
    const needle = draft.trim().toLowerCase();
    if (!needle) return [];
    return catalog
      .filter((name) => !items.includes(name.toLowerCase()) && name.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.toLowerCase().startsWith(needle)) - Number(a.toLowerCase().startsWith(needle)) || a.localeCompare(b))
      .slice(0, 8);
  }, [catalog, draft, items]);

  function addFiles(list: FileList | File[] | null) {
    if (!list) return;
    const incoming = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (!incoming.length) return;
    const next = [...files, ...incoming].slice(0, 8);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  }

  function onUploadDrag(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
    if (e.type === "dragenter" || e.type === "dragover") setDropOn(true);
    if (e.type === "dragleave" && !e.currentTarget.contains(e.relatedTarget as Node)) setDropOn(false);
  }

  function onUploadDrop(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDropOn(false);
    addFiles(e.dataTransfer.files);
  }

  function mergeSpotted(incoming: string[]) {
    setItems((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        const name = item.trim().toLowerCase();
        if (!name || dismissed.current.has(name) || next.includes(name)) continue;
        next.push(name);
      }
      return next;
    });
  }

  function applyIdentifyEvent(raw: string) {
    const ev = JSON.parse(raw) as { type: string; items?: string[]; provider?: string; error?: string };
    if (ev.provider) setProvider(ev.provider);
    if (ev.items) mergeSpotted(ev.items);
    if (ev.type === "error") throw new Error(ev.error || "Could not identify items");
  }

  async function identify(e: FormEvent) {
    e.preventDefault();
    setError("");
    dismissed.current = new Set();
    setItems([]);
    setLooked(true);
    setBusy(kind === "spice" ? "Reading spice labels…" : kind === "garden" ? "Reading garden photos…" : kind === "fridge" ? "Reading the fridge…" : "Reading shelf photos…");
    try {
      const prepared = await preparePantryPhotos(files);
      const form = new FormData();
      if (kind === "spice") form.append("kind", "spices");
      if (kind === "garden") form.append("kind", "garden");
      for (const file of prepared.photos) form.append("photos", file);
      for (const file of prepared.tiles) form.append("tiles", file);
      const res = await fetch("/api/pantry/identify", { method: "POST", body: form });
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({ error: "Could not identify items" }));
        throw new Error(data.error || "Could not identify items");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buf += decoder.decode(chunk.value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() || "";
        for (const part of parts) {
          const line = part.split("\n").find((row) => row.startsWith("data: "));
          if (line) applyIdentifyEvent(line.slice(6));
        }
      }
      const leftover = buf.split("\n").find((row) => row.startsWith("data: "));
      if (leftover) applyIdentifyEvent(leftover.slice(6));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not identify items");
    } finally {
      setBusy("");
    }
  }

  async function save() {
    setError("");
    setBusy(kind === "spice" ? "Saving spices…" : kind === "garden" ? "Saving the garden…" : kind === "fridge" ? "Saving the fridge…" : "Saving the pantry…");
    try {
      let photos = files;
      if (files.length) {
        try {
          photos = (await preparePantryPhotos(files)).photos;
        } catch {
          photos = files;
        }
      }
      const form = new FormData();
      form.append("items", JSON.stringify(items));
      form.append("source", provider);
      form.append("kind", kind);
      for (const file of photos) form.append("photos", file);
      const res = await fetch("/api/pantry/snapshots", { method: "POST", body: form });
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save snapshot");
      onSaved(data.snapshot as PantrySnap);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save snapshot");
    } finally {
      setBusy("");
    }
  }

  function pickItem(raw: string) {
    const name = raw.trim().toLowerCase();
    if (!name || items.includes(name)) return;
    dismissed.current.delete(name);
    setItems([...items, name]);
    setDraft("");
    setHighlight(-1);
  }

  function addItem(e: FormEvent) {
    e.preventDefault();
    pickItem(highlight >= 0 && suggestions[highlight] ? suggestions[highlight] : draft);
  }

  function onDraftKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? suggestions.length - 1 : h - 1));
    } else if (e.key === "Escape") {
      setHighlight(-1);
    }
  }

  return (
    <section className="mt-5">
      <h2 className="font-serif text-2xl">{title}</h2>
      <p className="mt-1 text-sm text-muted">{hint}</p>
      <form onSubmit={identify} className="mt-3 space-y-3">
        <div className="flex gap-2">
          <label className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl bg-terracotta text-sm font-semibold text-white">
            Take photo
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addFiles(e.target.files)} />
          </label>
          <label
            onDragEnter={onUploadDrag}
            onDragOver={onUploadDrag}
            onDragLeave={onUploadDrag}
            onDrop={onUploadDrop}
            className={`flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold ${
              dropOn ? "border-olive bg-olive/15 text-olive" : "border-rule bg-card"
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
        {files.length ? (
          <button type="submit" disabled={Boolean(busy)} className="h-12 w-full rounded-xl bg-olive font-semibold text-white disabled:opacity-50">
            {identifyLabel}
          </button>
        ) : null}
      </form>
      <form onSubmit={addItem} className="relative mt-3 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setHighlight(-1);
            }}
            onKeyDown={onDraftKey}
            placeholder={placeholder}
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
          />
          {suggestions.length ? (
            <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-rule bg-card shadow-sm">
              {suggestions.map((name, i) => (
                <li key={name}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pickItem(name)}
                    className={`block w-full px-3 py-2 text-left text-sm capitalize ${i === highlight ? "bg-olive/15 text-olive" : ""}`}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <button type="submit" className="h-11 rounded-xl border border-rule bg-card px-3 text-sm font-semibold">
          Add
        </button>
      </form>
      {looked || items.length ? (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-olive">
            {looked ? "Spotted" : "What you have"}
            {provider ? ` · ${provider}` : ""}
          </p>
          {looked && !items.length ? (
            <p className="mt-2 text-sm text-muted">{busy ? "Looking through the photos…" : "Nothing clear in the photos. Add items below."}</p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2">
            {items.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  dismissed.current.add(item);
                  setItems((prev) => prev.filter((i) => i !== item));
                }}
                className="rounded-full bg-card px-3 py-1 text-sm capitalize"
              >
                {item} ×
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void save()} disabled={Boolean(busy) || !items.length} className="mt-3 h-12 w-full rounded-xl bg-olive font-semibold text-white disabled:opacity-50">
            {saveLabel}
          </button>
        </div>
      ) : null}
      {busy ? <p className="mt-3 text-sm text-olive">{busy}</p> : null}
      {error ? <p className="mt-3 text-sm text-pass">{error}</p> : null}
    </section>
  );
}
