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
      <h1 className="font-serif text-4xl">Available</h1>
      <p className="mt-1 text-muted">
        {mode === "sauce"
          ? "Sauces you can make with the current pantry, spices, and garden. Turn kitchens on or off to change the mix."
          : "Recipes you can cook with the current pantry, spices, and garden. Turn kitchens on or off to change the mix. Mark who's eating so allergies are hidden and eating styles can bump dishes up."}
      </p>
      {foodUpdatedAt !== undefined ? <PantryStaleNotice createdAt={foodUpdatedAt} /> : null}
      <HouseholdBar onChange={() => void load(mode)} />
      <EatingBar onChange={() => void load(mode)} />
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
