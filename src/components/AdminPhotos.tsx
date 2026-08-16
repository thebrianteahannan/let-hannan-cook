"use client";

import { useEffect, useState } from "react";
import { RecipePhoto } from "@/components/RecipePhoto";

type Gap = { id: number; title: string; cuisine: string; sourceName: string; kind: "recipe" | "dessert" | "sauce" };

type Gaps = {
  recipeHave: number;
  recipeTotal: number;
  dessertHave: number;
  dessertTotal: number;
  sauceHave: number;
  sauceTotal: number;
  recipes: Gap[];
  desserts: Gap[];
  sauces: Gap[];
  filled?: number;
};

export function AdminPhotos() {
  const [data, setData] = useState<Gaps | null>(null);
  const [tab, setTab] = useState<"recipes" | "desserts" | "sauces">("recipes");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/cook/images");
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || "Could not load photos");
    setData(body);
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load photos"));
  }, []);

  async function findPhotos() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/cook/images", { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not find photos");
      setData(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find photos");
    } finally {
      setBusy(false);
    }
  }

  const rows = tab === "recipes" ? data?.recipes || [] : tab === "desserts" ? data?.desserts || [] : data?.sauces || [];
  const missing =
    tab === "recipes"
      ? (data?.recipeTotal || 0) - (data?.recipeHave || 0)
      : tab === "desserts"
        ? (data?.dessertTotal || 0) - (data?.dessertHave || 0)
        : (data?.sauceTotal || 0) - (data?.sauceHave || 0);
  const have = tab === "recipes" ? data?.recipeHave || 0 : tab === "desserts" ? data?.dessertHave || 0 : data?.sauceHave || 0;
  const total = tab === "recipes" ? data?.recipeTotal || 0 : tab === "desserts" ? data?.dessertTotal || 0 : data?.sauceTotal || 0;

  return (
    <section className="rounded-2xl border border-rule bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">Real photos</p>
      <p className="mt-1 text-sm text-muted">
        Recipes still on the colored stock graphic instead of a real dish photo. Desserts and sauces from Vote are listed too.
      </p>
      <div className="mt-3 grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setTab("recipes")}
          className={`h-10 rounded-lg text-xs font-semibold ${tab === "recipes" ? "bg-terracotta text-white" : "bg-cream text-muted"}`}
        >
          Recipes {data ? `(${data.recipeTotal - data.recipeHave})` : ""}
        </button>
        <button
          type="button"
          onClick={() => setTab("desserts")}
          className={`h-10 rounded-lg text-xs font-semibold ${tab === "desserts" ? "bg-[#A45D6A] text-white" : "bg-cream text-muted"}`}
        >
          Desserts {data ? `(${data.dessertTotal - data.dessertHave})` : ""}
        </button>
        <button
          type="button"
          onClick={() => setTab("sauces")}
          className={`h-10 rounded-lg text-xs font-semibold ${tab === "sauces" ? "bg-olive text-white" : "bg-cream text-muted"}`}
        >
          Sauces {data ? `(${data.sauceTotal - data.sauceHave})` : ""}
        </button>
      </div>
      <p className="mt-3 text-sm">
        {data ? `${have} of ${total} have a real photo · ${missing} still need one` : "Checking photos…"}
      </p>
      <button
        type="button"
        disabled={busy || !missing}
        onClick={() => void findPhotos()}
        className="mt-3 h-12 w-full rounded-xl bg-olive font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Looking up photos…" : "Find photos"}
      </button>
      {data?.filled ? <p className="mt-2 text-sm text-olive">Added {data.filled} photos this pass.</p> : null}
      <ul className="mt-3 max-h-80 divide-y divide-rule overflow-auto">
        {rows.map((row) => (
          <li key={`${row.kind}-${row.id}`} className="flex items-center gap-2 py-2">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
              <RecipePhoto title={row.title} cuisine={row.cuisine} compact />
            </div>
            <span className="min-w-0">
              <span className="block text-sm leading-tight">{row.title}</span>
              <span className="block text-xs capitalize text-muted">
                {row.cuisine}
                {row.sourceName ? ` · ${row.sourceName}` : ""}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {error ? <p className="mt-3 text-sm text-pass">{error}</p> : null}
    </section>
  );
}
