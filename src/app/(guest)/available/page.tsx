"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AvailableRecipes } from "@/components/AvailableRecipes";
import { EatingBar } from "@/components/EatingBar";
import { HouseholdBar, useTogether } from "@/components/HouseholdBar";
import { PageLoading } from "@/components/PageLoading";
import { PantryStaleNotice } from "@/components/PantryStaleNotice";
import { loadAvailableHome, readAvailableCache, watchAvailableCache, writeAvailableCache, type AvailableHome } from "@/lib/available-cache";

type Mode = "meal" | "sauce" | "dessert";

export default function AvailablePage() {
  const router = useRouter();
  const cached = useSyncExternalStore(watchAvailableCache, readAvailableCache, () => null);
  const [home, setHome] = useState<AvailableHome | null>(null);
  const [mode, setMode] = useState<Mode>("meal");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [kitchens, setKitchens] = useState(false);
  const [eating, setEating] = useState(false);
  const [scopeWait, setScopeWait] = useState(false);
  const [together, setTogether] = useTogether();
  const data = home ?? cached;
  const loadGen = useRef(0);
  const stash = useRef<AvailableHome | null>(null);

  async function refresh(force = false) {
    const gen = ++loadGen.current;
    setError("");
    if (!data) setBusy(true);
    try {
      const result = await loadAvailableHome(force);
      if (loadGen.current !== gen) return;
      if (result === "unauthorized") {
        router.replace("/");
        return;
      }
      if (result) setHome(result);
    } catch (err) {
      if (loadGen.current !== gen) return;
      setError(err instanceof Error ? err.message : "Could not match recipes");
    } finally {
      if (loadGen.current === gen) {
        setBusy(false);
        setScopeWait(false);
        stash.current = null;
      }
    }
  }

  useEffect(() => {
    void refresh();
  }, [router]);

  async function toggle(id: number, missing: string[]) {
    if (!data) return;
    const has = data.interestedIds.includes(id);
    setError("");
    try {
      const res = await fetch("/api/pantry/interested", {
        method: has ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId: id, snapshotId: null, missing, source: "pantry" }),
      });
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not update");
      const next = {
        ...data,
        interestedIds: has ? data.interestedIds.filter((row) => row !== id) : [id, ...data.interestedIds.filter((row) => row !== id)],
      };
      setHome(next);
      writeAvailableCache(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update");
    }
  }

  const tabClass = (id: Mode) => `min-h-10 flex-1 rounded-lg px-1 text-sm font-semibold ${mode === id ? "bg-olive text-white" : "text-muted"}`;

  if (!data) {
    return <PageLoading page="available" />;
  }

  const recipes = mode === "sauce" ? data.sauces : mode === "dessert" ? data.desserts : data.meals;

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">Ideas</h1>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setKitchens((on) => !on)}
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
            onClick={() => setEating((on) => !on)}
            aria-label={eating ? "Hide eating preferences" : "Eating preferences"}
            aria-pressed={eating}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${eating ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="9" cy="8" r="2.2" />
              <path d="M5.4 15c.5-2.2 1.9-3.4 3.6-3.4s3.1 1.2 3.6 3.4" />
              <circle cx="16.2" cy="8.4" r="1.8" />
              <path d="M13.4 15c.4-1.8 1.5-2.8 2.8-2.8 1.3 0 2.4 1 2.8 2.8" />
            </svg>
          </button>
        </div>
      </div>
      <p className="mt-1 text-muted">
        {data.pairing
          ? mode === "sauce"
            ? "Sauces you can make, plus sauces you can only make by pairing food from everyone who's here."
            : mode === "dessert"
              ? "Desserts you can make, plus desserts you can only make by pairing food from everyone who's here."
              : "Recipes you can make, plus dishes you can only make by pairing food from everyone who's here."
          : mode === "sauce"
            ? "Sauces you can make with the current pantry, spices, and garden."
            : mode === "dessert"
              ? "Desserts you can make with the current pantry, spices, and garden."
              : "Recipes you can cook with the current pantry, spices, and garden."}
      </p>
      <PantryStaleNotice createdAt={data.foodUpdatedAt} />
      {kitchens ? (
        <HouseholdBar
          use="ideas"
          onScope={(on) => {
            loadGen.current += 1;
            if (!stash.current) stash.current = home ?? cached;
            setTogether(on);
            setBusy(true);
            setScopeWait(true);
            setHome((prev) => {
              const base = prev ?? cached;
              if (!base) return prev;
              return { ...base, meals: [], desserts: [], sauces: [], pairing: on };
            });
          }}
          onRevert={(on) => {
            setTogether(on);
            setBusy(false);
            setScopeWait(false);
            if (stash.current) setHome(stash.current);
            stash.current = null;
          }}
          onChange={() => void refresh(true)}
        />
      ) : null}
      {eating ? <EatingBar onChange={() => void refresh(true)} /> : null}
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-rule bg-card p-1">
        <button type="button" onClick={() => setMode("meal")} className={tabClass("meal")}>
          Recipes
        </button>
        <button type="button" onClick={() => setMode("dessert")} className={tabClass("dessert")}>
          Desserts
        </button>
        <button type="button" onClick={() => setMode("sauce")} className={tabClass("sauce")}>
          Sauces
        </button>
      </div>
      {scopeWait ? (
        <PageLoading page="available" embed />
      ) : (
        <AvailableRecipes
          recipes={recipes}
          busy={busy}
          interestedIds={data.interestedIds}
          canMark={data.canMark}
          pairing={data.pairing}
          onToggle={(id, missing) => void toggle(id, missing)}
          noun={mode === "sauce" ? "sauce" : mode === "dessert" ? "dessert" : "recipe"}
        />
      )}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
  );
}
