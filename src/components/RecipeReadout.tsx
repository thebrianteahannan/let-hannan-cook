"use client";

import { useEffect, useMemo, useState } from "react";
import { CookAlong } from "@/components/CookAlong";
import { CookedStars } from "@/components/CookedStars";
import { RecipeMethod } from "@/components/RecipeMethod";
import { RecipePhoto } from "@/components/RecipePhoto";
import { RecipeVariantEdit } from "@/components/RecipeVariantEdit";
import { emptyCookedStars, type CookedRater, type CookedStarsInfo } from "@/lib/cooked-stars";
import { estimateRecipeMoney, formatShopMoney, moneyNameSkipped, type IngredientMoney } from "@/lib/shop-prices";
import type { RecipeCard } from "@/lib/types";

export type RecipeMatchInfo = {
  have: string[];
  missing: string[];
  canMake: boolean;
  cookCost?: number;
  shopCost?: number;
  bring?: { name: string; from: string }[];
  allergy?: { person: string; allergen: string };
  skipped?: string[];
  lines?: IngredientMoney[];
};

function lineCost(lines: IngredientMoney[], name: string) {
  return lines.find((row) => row.name.toLowerCase() === name.toLowerCase());
}

function moneyLabel(row?: IngredientMoney) {
  if (!row || !row.cost) return "";
  return `${formatShopMoney(row.cost)}${row.paid ? " · receipt" : ""}`;
}

export function RecipeCostLine({ cook = 0, shop = 0 }: { cook?: number; shop?: number }) {
  return (
    <span className="block text-xs text-muted">
      About {formatShopMoney(cook)} to make · {formatShopMoney(shop)} to buy missing
    </span>
  );
}

export function RecipeReadout({
  recipe,
  match,
  interested,
  onBack,
  onToggle,
  onPantryChange,
  onRecipeChange,
}: {
  recipe: RecipeCard;
  match?: RecipeMatchInfo | null;
  interested?: boolean;
  onBack: () => void;
  onToggle?: () => void;
  onPantryChange?: (next: RecipeMatchInfo) => void;
  onRecipeChange?: (recipe: RecipeCard) => void;
}) {
  const [museum, setMuseum] = useState(false);
  const [houseCooked, setHouseCooked] = useState(false);
  const [stars, setStars] = useState<CookedStarsInfo>(emptyCookedStars);
  const [cooking, setCooking] = useState(false);
  const [haveMatch, setHaveMatch] = useState(match || null);
  const [busy, setBusy] = useState("");
  const [host, setHost] = useState(false);
  const [editing, setEditing] = useState(false);
  const [card, setCard] = useState(recipe);
  const [cookedOn, setCookedOn] = useState("");
  const [skipped, setSkipped] = useState<string[]>(match?.skipped || []);
  const [lines, setLines] = useState<IngredientMoney[]>(match?.lines || []);

  function applyMuseum(data: {
    inMuseum?: boolean;
    houseCooked?: boolean;
    cookedOn?: string | null;
    starsAvg?: number;
    starsN?: number;
    myStars?: number;
    raters?: CookedRater[];
  }) {
    setMuseum(Boolean(data.inMuseum));
    setHouseCooked(Boolean(data.houseCooked));
    setCookedOn(data.cookedOn || "");
    setStars({
      starsAvg: data.starsAvg || 0,
      starsN: data.starsN || 0,
      myStars: data.myStars || 0,
      raters: data.raters || [],
    });
  }

  useEffect(() => {
    setCard(recipe);
    setEditing(false);
  }, [recipe.id]);

  useEffect(() => {
    setHaveMatch(match || null);
    setSkipped(match?.skipped || []);
    setLines(match?.lines || []);
    setCooking(false);
    let alive = true;
    void fetch(`/api/recipes/${card.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive || !data?.match) return;
        setLines(data.match.lines || []);
        setSkipped(data.match.skipped || []);
        setHaveMatch((cur) => ({
          ...(cur || data.match),
          ...data.match,
          allergy: cur?.allergy || data.match.allergy,
        }));
      });
    return () => {
      alive = false;
    };
  }, [card.id]);

  useEffect(() => {
    let alive = true;
    void fetch("/api/me")
      .then((res) => (res.ok ? res.json() : { guest: null }))
      .then((data) => {
        if (alive) setHost(Boolean(data.guest?.isHost));
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    void fetch(`/api/museum?recipeId=${card.id}`)
      .then((res) => (res.ok ? res.json() : { inMuseum: false }))
      .then((data) => {
        if (alive) applyMuseum(data);
      });
    return () => {
      alive = false;
    };
  }, [card.id]);

  async function toggleMuseum() {
    const res = await fetch("/api/museum", {
      method: museum ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: card.id }),
    });
    if (!res.ok) return;
    const next = await fetch(`/api/museum?recipeId=${card.id}`);
    if (next.ok) applyMuseum(await next.json());
  }

  async function rateStars(n: number) {
    setStars((cur) => ({ ...cur, myStars: n }));
    const res = await fetch("/api/museum", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: card.id, stars: n }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const next = await fetch(`/api/museum?recipeId=${card.id}`);
      if (next.ok) applyMuseum(await next.json());
      return;
    }
    applyMuseum(data);
  }

  async function saveCookedOn(value: string) {
    setCookedOn(value);
    const res = await fetch("/api/museum", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: card.id, cookedOn: value || null }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) applyMuseum(data);
  }

  async function spawnVersion() {
    setBusy("spawn");
    try {
      const res = await fetch(`/api/recipes/${card.id}/variant`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save a version");
      const next = data.recipe as RecipeCard;
      setCard(next);
      setEditing(true);
    } finally {
      setBusy("");
    }
  }

  async function addToPantry(name: string) {
    setBusy(name);
    try {
      const res = await fetch("/api/pantry/have", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, recipeId: card.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add to pantry");
      if (data.match) {
        const costs =
          typeof data.match.cookCost === "number"
            ? { cook: data.match.cookCost, shop: data.match.shopCost || 0 }
            : estimateRecipeMoney(card.ingredients, data.match.missing || [], [], data.match.skipped || skipped);
        const next = { ...data.match, cookCost: costs.cook, shopCost: costs.shop };
        setHaveMatch(next);
        setSkipped(next.skipped || skipped);
        if (next.lines) setLines(next.lines);
        onPantryChange?.(next);
      }
    } finally {
      setBusy("");
    }
  }

  async function toggleSkip(name: string) {
    const on = !moneyNameSkipped(skipped, name);
    setSkipped((cur) => (on ? [...cur, name] : cur.filter((row) => row.toLowerCase() !== name.toLowerCase())));
    setBusy(`skip:${name}`);
    try {
      const res = await fetch(`/api/recipes/${card.id}/skip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, skip: on }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not skip that ingredient");
      if (data.match) {
        setHaveMatch(data.match);
        setSkipped(data.match.skipped || []);
        if (data.match.lines) setLines(data.match.lines);
        onPantryChange?.(data.match);
      }
    } catch {
      setSkipped((cur) => (on ? cur.filter((row) => row.toLowerCase() !== name.toLowerCase()) : [...cur, name]));
    } finally {
      setBusy("");
    }
  }

  const costs = useMemo(() => {
    if (lines.length) {
      const cook = Math.round(lines.filter((row) => !moneyNameSkipped(skipped, row.name)).reduce((sum, row) => sum + row.cost, 0) * 100) / 100;
      const miss = new Set((haveMatch?.missing || []).map((name) => name.toLowerCase()));
      const shop =
        Math.round(
          lines
            .filter((row) => miss.has(row.name.toLowerCase()) && !moneyNameSkipped(skipped, row.name))
            .reduce((sum, row) => sum + row.cost, 0) * 100,
        ) / 100;
      return { cook, shop };
    }
    if (haveMatch && typeof haveMatch.cookCost === "number") {
      return { cook: haveMatch.cookCost, shop: haveMatch.shopCost || 0 };
    }
    return estimateRecipeMoney(card.ingredients, haveMatch?.missing ?? card.ingredients.map((ing) => ing.name), [], skipped);
  }, [card.ingredients, haveMatch, lines, skipped]);

  if (editing) {
    return (
      <RecipeVariantEdit
        recipe={card}
        onCancel={() => {
          setEditing(false);
          onRecipeChange?.(card);
        }}
        onSaved={(next) => {
          setCard(next);
          setEditing(false);
          onRecipeChange?.(next);
        }}
      />
    );
  }

  return (
    <article className="mt-5">
      <div className="flex gap-2">
        <button type="button" onClick={onBack} className="h-10 flex-1 rounded-xl border border-rule bg-card text-sm font-semibold">
          Back
        </button>
        {onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            className={`h-10 flex-1 rounded-xl text-sm font-semibold ${interested ? "bg-olive text-white" : "border border-rule bg-card"}`}
          >
            {interested ? "Cooking ✓" : "Cooking"}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => void toggleMuseum()}
        className={`mt-2 h-10 w-full rounded-xl text-sm font-semibold ${museum ? "bg-terracotta text-white" : "border border-rule bg-card"}`}
      >
        {museum ? "Cooked ✓" : "Cooked"}
      </button>
      {museum ? (
        <label className="mt-2 block text-sm text-muted">
          Last cooked
          <input
            type="date"
            value={cookedOn}
            onChange={(e) => void saveCookedOn(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
          />
        </label>
      ) : null}
      {host ? (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={busy === "spawn"}
            onClick={() => void spawnVersion()}
            className="h-10 flex-1 rounded-xl border border-rule bg-card text-sm font-semibold disabled:opacity-50"
          >
            Save a version
          </button>
          {card.parentId ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="h-10 flex-1 rounded-xl border border-rule bg-card text-sm font-semibold"
            >
              Edit this version
            </button>
          ) : null}
        </div>
      ) : null}
      {houseCooked || museum ? (
        <CookedStars
          myStars={stars.myStars}
          starsAvg={stars.starsAvg}
          starsN={stars.starsN}
          raters={stars.raters}
          onRate={(n) => void rateStars(n)}
        />
      ) : null}
      <div className="mt-3 h-48 overflow-hidden rounded-2xl">
        <RecipePhoto title={card.title} cuisine={card.cuisine} imageUrl={card.imageUrl} compact />
      </div>
      <h2 className="mt-3 font-serif text-3xl">{card.title}</h2>
      {card.variantNote ? <p className="mt-1 text-sm text-olive">{card.variantNote}</p> : null}
      <p className="mt-1 text-sm text-muted">
        {card.cookTimeMin} min · {card.servings} servings · {card.cuisine}
        {card.protein ? ` · ${card.protein}` : ""}
      </p>
      {card.summary ? <p className="mt-2 text-base">{card.summary}</p> : null}
      <div className="mt-3 rounded-xl border border-rule bg-card p-3">
        <p className="font-semibold">Estimated cost</p>
        <p className="mt-1 text-sm">About {formatShopMoney(costs.cook)} to make this</p>
        <p className="text-sm">
          {costs.shop > 0
            ? `About ${formatShopMoney(costs.shop)} to get the missing items`
            : "Nothing extra to buy for this pantry"}
        </p>
        <p className="mt-1 text-xs text-muted">Uses receipt prices when you have uploaded them. Otherwise a house grocery estimate.</p>
        {skipped.length ? (
          <p className="mt-1 text-xs text-muted">
            Skipping {skipped.join(", ")} — those stay off Shopping.
          </p>
        ) : null}
      </div>
      {haveMatch ? (
        haveMatch.missing.length ? (
          <div className="mt-3">
            <p className="font-semibold text-pass">
              Missing from this pantry
              {haveMatch.have.length ? ` · have ${haveMatch.have.length}` : ""}
            </p>
            <ul className="mt-1 space-y-1 text-sm text-pass">
              {haveMatch.missing.map((name) => {
                const from = haveMatch.bring?.find((hint) => hint.name.toLowerCase() === name.toLowerCase())?.from;
                const off = moneyNameSkipped(skipped, name);
                const price = moneyLabel(lineCost(lines, name));
                return (
                <li key={name} className={`flex items-center gap-1.5 ${off ? "text-muted line-through" : ""}`}>
                  <span className="min-w-0 flex-1 capitalize">
                    {name}
                    {price ? <span className="text-muted no-underline"> · {price}</span> : null}
                    {off ? <span className="text-muted no-underline"> · skipped</span> : null}
                    {from && !off ? <span className="text-muted"> · {from} can bring</span> : null}
                  </span>
                  <button
                    type="button"
                    disabled={busy === `skip:${name}`}
                    onClick={() => void toggleSkip(name)}
                    className="shrink-0 text-xs font-semibold disabled:opacity-50"
                  >
                    {off ? "Buy" : "Skip"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Add ${name} to pantry`}
                    disabled={busy === name}
                    onClick={() => void addToPantry(name)}
                    className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-current text-[12px] leading-none disabled:opacity-50"
                  >
                    +
                  </button>
                </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="mt-2 text-sm text-olive">You have everything</p>
        )
      ) : null}
      {match?.allergy ? (
        <p className="mt-3 rounded-xl border border-pass/40 bg-pass/10 p-3 text-sm text-pass">
          Skip for {match.allergy.person} — allergic to {match.allergy.allergen}.
        </p>
      ) : null}
      <p className="mt-4 font-semibold text-olive">Ingredients</p>
      <ul className="mt-1 space-y-1.5 text-base">
        {card.ingredients.map((ing) => {
          const need = Boolean(haveMatch?.missing.some((m) => m.toLowerCase() === ing.name.toLowerCase()));
          const off = moneyNameSkipped(skipped, ing.name);
          const price = moneyLabel(lineCost(lines, ing.name));
          return (
            <li key={ing.name} className={`flex items-start gap-2 ${off ? "text-muted" : need ? "text-pass" : ""}`}>
              <span className={`min-w-0 flex-1 ${off ? "line-through" : ""}`}>
                {ing.quantity} {ing.unit} {ing.name}
                {ing.optional ? " (optional)" : ""}
                {price ? <span className="text-muted no-underline"> · {price}</span> : null}
                {off ? <span className="text-muted no-underline"> · skipped</span> : need ? " · missing" : ""}
              </span>
              {ing.optional ? null : (
                <button
                  type="button"
                  disabled={busy === `skip:${ing.name}`}
                  onClick={() => void toggleSkip(ing.name)}
                  className="shrink-0 pt-0.5 text-xs font-semibold text-olive disabled:opacity-50"
                >
                  {off ? "Buy" : "Skip"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <RecipeMethod
        instructions={card.instructions}
        sourceName={card.sourceName}
        sourceUrl={card.sourceUrl}
        onCook={() => setCooking(true)}
      />
      {cooking ? <CookAlong recipe={card} onClose={() => setCooking(false)} /> : null}
    </article>
  );
}
