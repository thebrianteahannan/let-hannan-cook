"use client";

import { RecipeMethod } from "@/components/RecipeMethod";
import { RecipePhoto } from "@/components/RecipePhoto";
import type { RecipeCard as Card } from "@/lib/types";

export function RecipeCard({ recipe }: { recipe: Card }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-rule bg-card">
      <div className="recipe-drag relative h-44 shrink-0 cursor-grab touch-none active:cursor-grabbing">
        <RecipePhoto title={recipe.title} cuisine={recipe.cuisine} imageUrl={recipe.imageUrl} />
      </div>
      <div
        className="min-h-0 flex-1 overflow-y-scroll overscroll-contain px-5 py-3 touch-pan-y"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
          <span>{recipe.cookTimeMin} min</span>
          <span>{recipe.servings} servings</span>
          <span>{recipe.cuisine}</span>
          {recipe.protein ? <span>{recipe.protein}</span> : null}
        </div>
        <p className="mb-2 text-xs text-muted">Swipe the photo to vote. Scroll here for the full recipe.</p>
        {recipe.summary ? <p className="mb-2 text-base text-ink">{recipe.summary}</p> : null}
        <p className="mb-3 text-sm text-olive">
          {recipe.feedName}
          {" · "}
          {recipe.sourceUrl ? (
            <a href={recipe.sourceUrl} target="_blank" rel="noreferrer" className="underline" onPointerDown={(e) => e.stopPropagation()}>
              {recipe.sourceName}
            </a>
          ) : (
            recipe.sourceName
          )}
        </p>
        <p className="mb-1 font-semibold text-olive">Ingredients</p>
        <ul className="mb-3 list-disc pl-5">
          {recipe.ingredients.map((ing) => (
            <li key={ing.name}>
              {ing.quantity} {ing.unit} {ing.name}
              {ing.optional ? " (optional)" : ""}
            </li>
          ))}
        </ul>
        <RecipeMethod instructions={recipe.instructions} compact sourceName={recipe.sourceName} sourceUrl={recipe.sourceUrl} />
      </div>
    </article>
  );
}
