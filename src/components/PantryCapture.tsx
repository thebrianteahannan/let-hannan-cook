"use client";

import { DragEvent, FormEvent, KeyboardEvent, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isImageFile, openFilePicker, preparePantryPhotos } from "@/lib/photo-prep";
import type { PantrySnap } from "@/components/PantrySnapshots";

export function PantryCapture({
  kind,
  catalog,
  hint,
  placeholder,
  identifyLabel,
  saveLabel,
  onSaved,
}: {
  kind: "fridge" | "pantry" | "spice" | "garden";
  catalog: string[];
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

  function takeFiles(list: FileList | File[] | null) {
    if (!list) return;
    const incoming = Array.from(list).filter(isImageFile);
    if (!incoming.length) {
      if (list.length) setError("That file is not a photo the house can use. Try a JPG, PNG, or HEIC.");
      return;
    }
    setError("");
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
    takeFiles(e.dataTransfer.files);
  }

  function mergeNames(prev: string[], incoming: string[]) {
    const next = [...prev];
    for (const item of incoming) {
      const name = item.trim().toLowerCase();
      if (!name || dismissed.current.has(name) || next.includes(name)) continue;
      next.push(name);
    }
    return next;
  }

  function mergeSpotted(incoming: string[]) {
    setItems((prev) => mergeNames(prev, incoming));
  }

  async function identify(e: FormEvent) {
    e.preventDefault();
    setError("");
    dismissed.current = new Set();
    setItems([]);
    setLooked(true);
    setBusy(kind === "spice" ? "Reading spice labels…" : kind === "garden" ? "Reading garden photos…" : kind === "fridge" ? "Reading the fridge…" : "Reading shelf photos…");
    let spotted: string[] = [];
    let spottedFrom = "";
    try {
      const prepared = await preparePantryPhotos(files);
      const form = new FormData();
      if (kind === "spice") form.append("kind", "spices");
      if (kind === "garden") form.append("kind", "garden");
      for (const file of prepared.photos) form.append("photos", file);
      if (kind !== "garden") {
        for (const file of prepared.tiles) form.append("tiles", file);
      }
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
      const take = (raw: string) => {
        const ev = JSON.parse(raw) as { type: string; items?: string[]; provider?: string; error?: string };
        if (ev.provider) {
          spottedFrom = ev.provider;
          setProvider(ev.provider);
        }
        if (ev.items) {
          spotted = mergeNames(spotted, ev.items);
          mergeSpotted(ev.items);
        }
        if (ev.type === "error") throw new Error(ev.error || "Could not identify items");
      };
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buf += decoder.decode(chunk.value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() || "";
        for (const part of parts) {
          const line = part.split("\n").find((row) => row.startsWith("data: "));
          if (line) take(line.slice(6));
        }
      }
      const leftover = buf.split("\n").find((row) => row.startsWith("data: "));
      if (leftover) take(leftover.slice(6));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not identify items");
      setBusy("");
      return;
    }
    setBusy("");
    if (spotted.length) {
      await persist(kind === "garden" ? spotted.slice(0, 8) : spotted.slice(0, 100), spottedFrom);
    }
  }

  async function persist(toSave: string[], source = provider) {
    if (!toSave.length) return;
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
      form.append("items", JSON.stringify(toSave));
      form.append("source", source);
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

  async function save() {
    await persist(items);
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

  const photoCue =
    kind === "fridge"
      ? "Photograph the fridge"
      : kind === "pantry"
        ? "Photograph the shelves"
        : kind === "spice"
          ? "Photograph the spice rack"
          : "Photograph the garden";

  return (
    <section className="mt-3">
      <p className="text-sm text-muted">{hint}</p>
      <div className="mt-3 overflow-hidden rounded-2xl border border-rule bg-card shadow-sm">
        <form
          onSubmit={identify}
          onDragEnter={onUploadDrag}
          onDragOver={onUploadDrag}
          onDragLeave={onUploadDrag}
          onDrop={onUploadDrop}
          className={dropOn ? "bg-olive/10" : ""}
        >
          <div className="flex flex-col items-center px-4 pb-4 pt-5 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-olive/10 text-olive">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 8.5h3l1.2-2h7.6l1.2 2H20a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5Z" />
                <circle cx="12" cy="13.5" r="3" />
              </svg>
            </span>
            <p className="mt-3 font-serif text-xl">{dropOn ? "Drop photos here" : photoCue}</p>
            <p className="mt-1 text-sm text-muted">Take a photo or choose one from this phone.</p>
            <div className="mt-4 grid w-full grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => openFilePicker(takeFiles, { camera: true })}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-terracotta text-sm font-semibold text-white"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M4 9h2.2L8 7h8l1.8 2H20v9H4V9z" />
                </svg>
                Take photo
              </button>
              <button
                type="button"
                onClick={() => openFilePicker(takeFiles, { multiple: true })}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-rule bg-cream text-sm font-semibold"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="4" y="5" width="16" height="14" rx="2" />
                  <path d="m8 15 3-3.5 2.2 2.4L16 11l4 5" />
                </svg>
                Choose
              </button>
            </div>
          </div>
          {previews.length ? (
            <div className="grid grid-cols-4 gap-2 px-4 pb-3">
              {previews.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className="aspect-square w-full rounded-lg object-cover" />
              ))}
            </div>
          ) : null}
          {files.length ? (
            <div className="px-4 pb-4">
              <button type="submit" disabled={Boolean(busy)} className="h-12 w-full rounded-xl bg-olive font-semibold text-white disabled:opacity-50">
                {identifyLabel}
              </button>
            </div>
          ) : null}
        </form>
        <form onSubmit={addItem} className="relative border-t border-rule px-3 py-3">
          <div className="flex gap-2">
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
                className="h-11 w-full rounded-xl border border-rule bg-cream px-3 text-sm"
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
            <button type="submit" className="h-11 rounded-xl bg-olive px-4 text-sm font-semibold text-white">
              Add
            </button>
          </div>
        </form>
      </div>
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
