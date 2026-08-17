"use client";

import { FormEvent, useEffect, useState } from "react";
import { preparePantryPhotos } from "@/lib/photo-prep";

type Ping = {
  id: number;
  guestId: number;
  by: string;
  name: string;
  imageUrl: string | null;
};

function recipeRows(data: { suggestions?: Ping[] }) {
  return data.suggestions || [];
}

export function RecipeRequest({
  canSuggestPhoto,
  hint = "",
  noun = "recipe",
}: {
  canSuggestPhoto: boolean;
  hint?: string;
  noun?: "recipe" | "sauce" | "dessert";
}) {
  const [title, setTitle] = useState("");
  const [rows, setRows] = useState<Ping[]>([]);
  const [meId, setMeId] = useState(0);
  const [canClose, setCanClose] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function load() {
    const res = await fetch("/api/suggestions?kind=recipe");
    if (!res.ok) return;
    const data = await res.json();
    setRows(recipeRows(data));
    setMeId(data.meId || 0);
    setCanClose(Boolean(data.canReview));
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (hint) setTitle(hint);
  }, [hint]);

  async function sendName(name: string) {
    setError("");
    setOk("");
    setBusy("Sending…");
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "recipe", name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not request");
      await load();
      setTitle("");
      setOk("Requested. An admin will see it on Suggestions.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not request");
    } finally {
      setBusy("");
    }
  }

  function onName(e: FormEvent) {
    e.preventDefault();
    void sendName(title);
  }

  async function onPhoto(files: FileList | null) {
    const file = files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    setError("");
    setOk("");
    setBusy("Sending photo…");
    try {
      const prepared = await preparePantryPhotos([file]);
      const form = new FormData();
      form.append("kind", "recipe");
      if (title.trim()) form.append("name", title.trim());
      form.append("photo", prepared.photos[0] || file);
      const res = await fetch("/api/suggestions", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send");
      await load();
      setTitle("");
      setOk("Pinged Suggest this recipe.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send");
    } finally {
      setBusy("");
    }
  }

  async function close(id: number) {
    setError("");
    const res = await fetch(`/api/suggestions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "skip" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not clear");
      return;
    }
    await load();
  }

  return (
    <section className="mt-4 rounded-xl border border-rule bg-card p-3">
      <p className="text-sm font-semibold">Request a {noun}</p>
      <p className="mt-1 text-xs text-muted">
        Type a name if it is not in the house yet. It waits on Suggestions for an admin.
        {canSuggestPhoto ? ` House admins can also upload a photo as a Suggest this ${noun} ping.` : ""}
      </p>
      <form onSubmit={onName} className="mt-3 flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={noun === "sauce" ? "Sauce name" : noun === "dessert" ? "Dessert name" : "Recipe name"}
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-xl border border-rule bg-cream px-3 text-sm"
        />
        <button type="submit" disabled={Boolean(busy)} className="h-11 rounded-xl bg-olive px-3 text-sm font-semibold text-white">
          Request
        </button>
      </form>
      {canSuggestPhoto ? (
        <label className="mt-2 flex h-11 cursor-pointer items-center justify-center rounded-xl border border-rule text-sm font-semibold">
          Suggest this {noun}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => void onPhoto(e.target.files)} />
        </label>
      ) : null}
      {hint && hint !== title.trim() ? (
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => void sendName(hint)}
          className="mt-2 w-full text-left text-sm font-semibold text-olive"
        >
          Request “{hint}”
        </button>
      ) : null}
      {busy ? <p className="mt-2 text-xs text-olive">{busy}</p> : null}
      {ok ? <p className="mt-2 text-xs text-olive">{ok}</p> : null}
      {error ? <p className="mt-2 text-xs text-pass">{error}</p> : null}
      {rows.length ? (
        <ul className="mt-3 divide-y divide-rule rounded-lg border border-rule">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-2 p-2">
              {row.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-tight">{row.name}</span>
                <span className="block text-xs text-muted">{row.by} asked to add this</span>
              </span>
              {canClose || row.guestId === meId ? (
                <button type="button" onClick={() => void close(row.id)} className="shrink-0 text-xs font-semibold text-pass">
                  Done
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
