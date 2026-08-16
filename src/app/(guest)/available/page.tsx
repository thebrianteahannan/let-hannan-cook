"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AvailableRecipes, type PantryRecipe } from "@/components/AvailableRecipes";
import { EatingBar } from "@/components/EatingBar";
import { HouseholdBar } from "@/components/HouseholdBar";
import { PageLoading } from "@/components/PageLoading";
import { PantryStaleNotice } from "@/components/PantryStaleNotice";
import { latestFoodCreatedAt } from "@/lib/pantry-fresh";

type Mode = "meal" | "sauce";

export default function AvailablePage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("meal");
  const [recipes, setRecipes] = useState<PantryRecipe[] | null>(null);
  const [interestedIds, setInterestedIds] = useState<number[]>([]);
  const [canMark, setCanMark] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [foodUpdatedAt, setFoodUpdatedAt] = useState<string | null | undefined>(undefined);
  const [kitchens, setKitchens] = useState(false);
  const [eating, setEating] = useState(false);

  async function load(next = mode) {
    setError("");
    setBusy(true);
    try {
      const [matchRes, interestRes, meRes, foodRes] = await Promise.all([
        fetch("/api/pantry/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: next }),
        }),
        fetch("/api/pantry/interested"),
        fetch("/api/me"),
        fetch("/api/pantry/snapshots?kind=fridge"),
      ]);
      if (matchRes.status === 401 || interestRes.status === 401 || meRes.status === 401) {
        router.replace("/");
        return;
      }
      const matchData = await matchRes.json();
      const interestData = await interestRes.json();
      const meData = await meRes.json();
      const foodData = await foodRes.json();
      if (!matchRes.ok) throw new Error(matchData.error || "Could not match recipes");
      setFoodUpdatedAt(latestFoodCreatedAt(foodData.snapshots || [], meData.guest?.id ?? null));
      setRecipes(matchData.recipes || []);
      setInterestedIds(
        (interestData.recipes || [])
          .filter((row: { snapshotId: number | null }) => row.snapshotId == null)
          .map((row: { id: number }) => row.id),
      );
      setCanMark(Boolean(interestData.canMark));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not match recipes");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setRecipes(null);
    void load(mode);
  }, [mode, router]);

  async function toggle(id: number, missing: string[]) {
    const has = interestedIds.includes(id);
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update");
      setInterestedIds((ids) => (has ? ids.filter((row) => row !== id) : [id, ...ids.filter((row) => row !== id)]));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update");
    }
  }

  const tabClass = (id: Mode) => `min-h-10 flex-1 rounded-lg px-1 text-sm font-semibold ${mode === id ? "bg-olive text-white" : "text-muted"}`;

  if (recipes === null) {
    return <PageLoading page="available" />;
  }

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">Available</h1>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setKitchens((on) => !on)}
            aria-label={kitchens ? "Hide kitchens" : "Kitchens"}
            aria-pressed={kitchens}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${kitchens ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M4 11.5 12 5l8 6.5" />
              <path d="M6.5 10.5V19h11v-8.5" />
              <path d="M10 19v-5h4v5" />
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
        {mode === "sauce"
          ? "Sauces you can make with the current pantry, spices, and garden."
          : "Recipes you can cook with the current pantry, spices, and garden."}
      </p>
      {foodUpdatedAt !== undefined ? <PantryStaleNotice createdAt={foodUpdatedAt} /> : null}
      {kitchens ? <HouseholdBar onChange={() => void load(mode)} /> : null}
      {eating ? <EatingBar onChange={() => void load(mode)} /> : null}
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-rule bg-card p-1">
        <button type="button" onClick={() => setMode("meal")} className={tabClass("meal")}>
          Recipes
        </button>
        <button type="button" onClick={() => setMode("sauce")} className={tabClass("sauce")}>
          Sauces
        </button>
      </div>
      <AvailableRecipes
        recipes={recipes}
        busy={busy}
        interestedIds={interestedIds}
        canMark={canMark}
        onToggle={(id, missing) => void toggle(id, missing)}
        noun={mode === "sauce" ? "sauce" : "recipe"}
      />
      {busy ? (
        <p className="mt-4 text-sm text-olive">{mode === "sauce" ? "Matching house sauces…" : "Matching the house recipes…"}</p>
      ) : null}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
  );
}
