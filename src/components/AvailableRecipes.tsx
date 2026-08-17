"use client";

import { useState } from "react";
import { RecipePhoto } from "@/components/RecipePhoto";
import { RecipeCostLine, RecipeReadout, type RecipeMatchInfo } from "@/components/RecipeReadout";
import { decodeHtml } from "@/lib/format";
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
  eatHint?: string;
  bring?: { name: string; from: string }[];
  paired?: boolean;
};

export function AvailableRecipes({
  recipes,
  busy,
  interestedIds,
  onToggle,
  canMark = false,
  noun = "recipe",
  pairing = false,
}: {
  recipes: PantryRecipe[];
  busy: boolean;
  interestedIds: number[];
  onToggle: (id: number, missing: string[]) => void;
  canMark?: boolean;
  noun?: "recipe" | "sauce" | "dessert";
  pairing?: boolean;
}) {
  const [detail, setDetail] = useState<RecipeCard | null>(null);
  const [detailMatch, setDetailMatch] = useState<RecipeMatchInfo | null>(null);
  const [opening, setOpening] = useState(false);
  useKeepSpot(Boolean(detail));
  const ready = recipes.filter((row) => row.canMake).length;
  const paired = recipes.filter((row) => row.paired).length;
  const plural = noun === "sauce" ? "sauces" : noun === "dessert" ? "desserts" : "recipes";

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
        {pairing
          ? `${ready} ready now · ${paired} ${plural} only by pairing`
          : `${ready} ready now · ${recipes.length} ${plural} with what you have`}
      </p>
      <p className="text-sm text-muted">
        Tap a {noun} to read it.{canMark ? " Tap Menu+ to add them." : ""}
      </p>
      {opening ? <p className="mt-2 text-sm text-olive">Opening {noun}…</p> : null}
      {!recipes.length ? (
        <p className="mt-3 text-muted">
          {pairing
            ? "Nothing you can make from your food or by pairing yet. Add items on My Food."
            : noun === "sauce"
              ? "Nothing close yet. Add more items on My Food, or pull sauce sources in Admin."
              : noun === "dessert"
                ? "Nothing close yet. Add more items on My Food, or browse Desserts on Recipes."
                : "Nothing close yet. Add more items on My Food, or cook Together with the family."}
        </p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {recipes.map((row) => {
            const title = decodeHtml(row.title);
            return (
            <li key={row.id} className="overflow-hidden rounded-xl border border-rule bg-card">
              <button type="button" onClick={() => void openRecipe(row.id)} className="block w-full text-left">
                <div className="h-24 w-full overflow-hidden">
                  <RecipePhoto title={title} cuisine={row.cuisine} imageUrl={row.imageUrl} compact />
                </div>
                <div className="px-2 py-2">
                  <p className="font-serif text-base leading-tight">{title}</p>
                  {row.eatHint ? <p className="mt-0.5 truncate text-xs text-olive">{row.eatHint}</p> : null}
                  <p className="mt-0.5 text-xs text-muted">
                    {row.canMake ? "Ready" : `Need ${row.missing.length}`}
                    {row.paired ? " · pairing" : ""}
                    {` · ${row.cookTimeMin} min`}
                  </p>
                  <RecipeCostLine cook={row.cookCost} shop={row.shopCost} />
                  {row.missing.length ? (
                    <p className="truncate text-xs text-pass">
                      {row.missing.slice(0, 3).join(", ")}
                      {row.bring?.length ? ` · ${row.bring[0].from}` : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-olive">You have everything</p>
                  )}
                </div>
              </button>
              {canMark ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onToggle(row.id, row.missing)}
                className={`mx-2 mb-2 w-[calc(100%-1rem)] rounded-full px-2 py-1 text-xs font-semibold ${
                  interestedIds.includes(row.id) ? "bg-olive text-white" : "border border-rule"
                }`}
              >
                {interestedIds.includes(row.id) ? "Menu ✓" : "Menu+"}
              </button>
              ) : interestedIds.includes(row.id) ? (
                <span className="mx-2 mb-2 block rounded-full bg-olive px-2 py-1 text-center text-xs font-semibold text-white">Menu ✓</span>
              ) : null}
            </li>
            );
          })}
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
