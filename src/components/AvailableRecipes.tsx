"use client";

import { useState } from "react";
import { RecipePhoto } from "@/components/RecipePhoto";
import { RecipeCostLine, RecipeReadout, type RecipeMatchInfo } from "@/components/RecipeReadout";
import { useKeepSpot } from "@/lib/keep-spot";
import type { RecipeCard } from "@/lib/types";

export type PantryRecipe = {
  id: number;
  title: string;
  imageUrl: string;
  cuisine: string;
  cookTimeMin: number;
  have: string[];
  missing: string[];
  cookCost: number;
  shopCost: number;
  coverage: number;
  canMake: boolean;
  bring?: { name: string; from: string }[];
  eatHint?: string;
};

export function AvailableRecipes({
  recipes,
  busy,
  interestedIds,
  onToggle,
  canMark = false,
  noun = "recipe",
}: {
  recipes: PantryRecipe[];
  busy: boolean;
  interestedIds: number[];
  onToggle: (id: number, missing: string[]) => void;
  canMark?: boolean;
  noun?: "recipe" | "sauce";
}) {
  const [detail, setDetail] = useState<RecipeCard | null>(null);
  const [detailMatch, setDetailMatch] = useState<RecipeMatchInfo | null>(null);
  const [opening, setOpening] = useState(false);
  useKeepSpot(Boolean(detail));
  const ready = recipes.filter((row) => row.canMake).length;
  const plural = noun === "sauce" ? "sauces" : "recipes";

  async function openRecipe(id: number) {
    setOpening(true);
    try {
      const res = await fetch(`/api/recipes/${id}`);
      const data = await res.json();
      if (res.ok && data.recipe) {
        setDetail(data.recipe as RecipeCard);
        setDetailMatch(data.match || recipes.find((row) => row.id === id) || null);
      }
    } finally {
      setOpening(false);
    }
  }

  return (
    <>
    <section hidden={Boolean(detail)} className="mt-5">
      <p className="text-sm text-muted">
        {ready} ready now · {recipes.length} {plural} with what you have
      </p>
      <p className="text-sm text-muted">
        Tap a {noun} to read it.{canMark ? " Mark ones we will cook." : ""}
      </p>
      {opening ? <p className="mt-2 text-sm text-olive">Opening {noun}…</p> : null}
      {!recipes.length ? (
        <p className="mt-3 text-muted">
          {noun === "sauce"
            ? "Nothing close yet. Add more items on Pantry, or pull sauce sources in Admin."
            : "Nothing close yet. Add more items on Pantry, or turn on another kitchen."}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-card">
          {recipes.map((row) => (
            <li key={row.id} className="flex gap-3 p-2">
              <button type="button" onClick={() => void openRecipe(row.id)} className="flex min-w-0 flex-1 gap-3 text-left">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                  <RecipePhoto title={row.title} cuisine={row.cuisine} imageUrl={row.imageUrl} compact />
                </div>
                <div className="min-w-0">
                  <p className="font-serif text-lg leading-tight">{row.title}</p>
                  {row.eatHint ? <p className="text-xs text-olive">{row.eatHint}</p> : null}
                  <p className="text-xs text-muted">
                    {row.canMake ? "You have everything" : `Have ${row.have.length} · need ${row.missing.length} more`}
                    {` · ${row.cookTimeMin} min`}
                  </p>
                  <RecipeCostLine cook={row.cookCost} shop={row.shopCost} />
                  {row.missing.length ? (
                    <p className="truncate text-xs text-pass">
                      Missing: {row.missing.slice(0, 6).join(", ")}
                      {row.bring?.length ? ` · ${row.bring[0].from} can bring ${row.bring[0].name}` : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-olive">Ready to cook</p>
                  )}
                </div>
              </button>
              {canMark ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onToggle(row.id, row.missing)}
                className={`shrink-0 self-center rounded-full px-2 py-1 text-xs font-semibold ${
                  interestedIds.includes(row.id) ? "bg-olive text-white" : "border border-rule"
                }`}
              >
                {interestedIds.includes(row.id) ? "Cooking ✓" : "Cooking"}
              </button>
              ) : interestedIds.includes(row.id) ? (
                <span className="shrink-0 self-center rounded-full bg-olive px-2 py-1 text-xs font-semibold text-white">Cooking ✓</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
    {detail ? (
      <RecipeReadout
        recipe={detail}
        match={detailMatch || recipes.find((row) => row.id === detail.id)}
        interested={interestedIds.includes(detail.id)}
        onBack={() => {
          setDetail(null);
          setDetailMatch(null);
        }}
        onToggle={canMark ? () => onToggle(detail.id, recipes.find((row) => row.id === detail.id)?.missing || []) : undefined}
        onRecipeChange={setDetail}
        onPantryChange={setDetailMatch}
      />
    ) : null}
    </>
  );
}
