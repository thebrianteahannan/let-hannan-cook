"use client";

import { FormEvent, useMemo, useState } from "react";
import { formatIngredientLine, parseIngredientLine, todayYmd } from "@/lib/recipe-variants";
import type { RecipeCard } from "@/lib/types";

export function RecipeVariantEdit({
  recipe,
  onCancel,
  onSaved,
}: {
  recipe: RecipeCard;
  onCancel: () => void;
  onSaved: (recipe: RecipeCard) => void;
}) {
  const [variantNote, setVariantNote] = useState(recipe.variantNote || "");
  const [title, setTitle] = useState(recipe.title);
  const [summary, setSummary] = useState(recipe.summary);
  const [cookTimeMin, setCookTimeMin] = useState(String(recipe.cookTimeMin));
  const [servings, setServings] = useState(String(recipe.servings));
  const [instructions, setInstructions] = useState(recipe.instructions);
  const [ingredients, setIngredients] = useState(recipe.ingredients.map((ing) => formatIngredientLine(ing)).join("\n"));
  const [markCooked, setMarkCooked] = useState(false);
  const [cookedOn, setCookedOn] = useState(todayYmd());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const parsed = useMemo(
    () => ingredients.split("\n").map(parseIngredientLine).filter((row): row is NonNullable<typeof row> => Boolean(row)),
    [ingredients],
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!parsed.length) {
      setError("Add at least one ingredient");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/recipes/${recipe.id}/variant`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantNote,
          title,
          summary,
          instructions,
          cookTimeMin: Number(cookTimeMin),
          servings: Number(servings),
          ingredients: parsed,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save this version");
      const saved = data.recipe as RecipeCard;
      if (markCooked) {
        const cooked = await fetch("/api/museum", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipeId: saved.id }),
        });
        if (!cooked.ok) throw new Error("Saved the version, but could not mark it cooked");
        if (cookedOn) {
          await fetch("/api/museum", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ recipeId: saved.id, cookedOn }),
          });
        }
      }
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this version");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-5">
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="h-10 flex-1 rounded-xl border border-rule bg-card text-sm font-semibold">
          Cancel
        </button>
        <button type="submit" disabled={busy} className="h-10 flex-1 rounded-xl bg-olive text-sm font-semibold text-white disabled:opacity-50">
          {busy ? "Saving…" : "Save version"}
        </button>
      </div>
      <label className="mt-4 block text-sm font-semibold">
        How this version differs
        <input
          value={variantNote}
          onChange={(e) => setVariantNote(e.target.value)}
          maxLength={80}
          placeholder="no wine, crockpot, Julia’s"
          className="mt-1 h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm font-normal"
        />
      </label>
      <label className="mt-3 block text-sm font-semibold">
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="mt-1 h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm font-normal"
        />
      </label>
      <label className="mt-3 block text-sm font-semibold">
        Summary
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-xl border border-rule bg-card px-3 py-2 text-sm font-normal"
        />
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="block text-sm font-semibold">
          Minutes
          <input
            type="number"
            min={1}
            value={cookTimeMin}
            onChange={(e) => setCookTimeMin(e.target.value)}
            required
            className="mt-1 h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm font-normal"
          />
        </label>
        <label className="block text-sm font-semibold">
          Servings
          <input
            type="number"
            min={1}
            value={servings}
            onChange={(e) => setServings(e.target.value)}
            required
            className="mt-1 h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm font-normal"
          />
        </label>
      </div>
      <label className="mt-3 block text-sm font-semibold">
        Ingredients
        <textarea
          value={ingredients}
          onChange={(e) => setIngredients(e.target.value)}
          rows={8}
          placeholder={"2 cups onion\n1/2 tsp salt"}
          className="mt-1 w-full rounded-xl border border-rule bg-card px-3 py-2 text-sm font-normal"
        />
      </label>
      <p className="mt-1 text-xs text-muted">One per line: quantity, unit, name. Add (optional) if it is optional.</p>
      <label className="mt-3 block text-sm font-semibold">
        Method
        <textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          rows={8}
          className="mt-1 w-full rounded-xl border border-rule bg-card px-3 py-2 text-sm font-normal"
        />
      </label>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={markCooked} onChange={(e) => setMarkCooked(e.target.checked)} />
        I cooked this version
      </label>
      {markCooked ? (
        <label className="mt-2 block text-sm font-semibold">
          Last cooked
          <input
            type="date"
            value={cookedOn}
            onChange={(e) => setCookedOn(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm font-normal"
          />
        </label>
      ) : null}
      {error ? <p className="mt-3 text-sm text-pass">{error}</p> : null}
    </form>
  );
}
