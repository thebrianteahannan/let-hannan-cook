"use client";

import { KeyboardEvent, useEffect, useMemo, useState } from "react";
import { RecipePhoto } from "@/components/RecipePhoto";
import type { Direction } from "@/lib/types";

export type VoteKind = "recipes" | "foods" | "snacks" | "cuisines" | "drinks" | "desserts" | "sauces";

type Vote = { id: number; title: string; category: string; imageUrl: string; direction: Direction };

const POST: Record<VoteKind, { url: string; key: string; image?: string }> = {
  recipes: { url: "/api/swipe", key: "recipeId" },
  foods: { url: "/api/foods/swipe", key: "ingredientId", image: "/api/foods/image" },
  snacks: { url: "/api/snacks/swipe", key: "snackId", image: "/api/snacks/image" },
  cuisines: { url: "/api/categories/swipe", key: "categoryId", image: "/api/categories/image" },
  drinks: { url: "/api/drinks/swipe", key: "drinkId", image: "/api/drinks/image" },
  desserts: { url: "/api/desserts/swipe", key: "dessertId", image: "/api/desserts/image" },
  sauces: { url: "/api/sauces/swipe", key: "sauceId", image: "/api/sauces/image" },
};

export function ChangeVote({ kind, refreshKey = 0, mode = "all" }: { kind: VoteKind; refreshKey?: number; mode?: string }) {
  const [votes, setVotes] = useState<Vote[]>([]);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(-1);
  const [picked, setPicked] = useState<Vote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadVotes() {
    const res = await fetch(`/api/votes/mine?kind=${kind}&mode=${encodeURIComponent(mode)}`);
    const data = await (res.ok ? res.json() : { votes: [] });
    setVotes(data.votes || []);
  }

  useEffect(() => {
    setQuery("");
    setPicked(null);
    setHighlight(-1);
    void loadVotes();
  }, [kind, mode, refreshKey]);

  const needle = query.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (!needle || picked) return [];
    return votes
      .filter((row) => row.title.toLowerCase().includes(needle) || row.category.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.title.toLowerCase().startsWith(needle)) - Number(a.title.toLowerCase().startsWith(needle)) || a.title.localeCompare(b.title))
      .slice(0, 8);
  }, [needle, picked, votes]);

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? suggestions.length - 1 : h - 1));
    } else if (e.key === "Enter" && suggestions[highlight]) {
      e.preventDefault();
      choose(suggestions[highlight]);
    } else if (e.key === "Escape") {
      setPicked(null);
      setHighlight(-1);
    }
  }

  function choose(row: Vote) {
    setPicked(row);
    setQuery(row.title);
    setHighlight(-1);
    setError("");
  }

  async function setDirection(direction: Direction) {
    if (!picked || picked.direction === direction || busy) return;
    setBusy(true);
    setError("");
    try {
      const spec = POST[kind];
      const res = await fetch(spec.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [spec.key]: picked.id, direction, ...(kind === "recipes" ? { mode } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not change that vote");
      const next = { ...picked, direction };
      setPicked(next);
      setVotes((rows) => rows.map((row) => (row.id === next.id ? next : row)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change that vote");
    } finally {
      setBusy(false);
    }
  }

  const photo = POST[kind].image;
  const hint =
    kind === "recipes" && mode !== "all" ? `Change a ${mode} vote from this week` : kind === "recipes" ? "Change a vote from this week" : "Change a vote you already made";

  return (
    <div className="relative mb-2">
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setPicked(null);
          setHighlight(-1);
        }}
        onKeyDown={onKey}
        onFocus={() => void loadVotes()}
        placeholder={hint}
        autoComplete="off"
        type="search"
        className="h-10 w-full rounded-xl border border-rule bg-card px-3 text-sm"
      />
      {suggestions.length ? (
        <ul className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-rule bg-card shadow-sm">
          {suggestions.map((row, i) => (
            <li key={row.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(row)}
                className={`flex w-full items-center gap-2 px-2 py-2 text-left ${i === highlight ? "bg-olive/15" : ""}`}
              >
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg">
                  <RecipePhoto title={row.title} cuisine={row.category} imageUrl={row.imageUrl} compact resolve={Boolean(photo)} resolveUrl={photo} />
                </div>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm capitalize">{row.title}</span>
                  <span className="text-xs text-muted">{row.direction === "like" ? "Liked" : "Passed"}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {picked ? (
        <div className="mt-2 flex items-center gap-2 rounded-xl border border-rule bg-card px-2 py-2">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
            <RecipePhoto title={picked.title} cuisine={picked.category} imageUrl={picked.imageUrl} compact resolve={Boolean(photo)} resolveUrl={photo} />
          </div>
          <p className="min-w-0 flex-1 truncate text-sm capitalize">{picked.title}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void setDirection("like")}
            className={`h-8 rounded-full px-3 text-xs font-semibold ${picked.direction === "like" ? "bg-like text-white" : "border border-rule text-muted"}`}
          >
            Like
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void setDirection("pass")}
            className={`h-8 rounded-full px-3 text-xs font-semibold ${picked.direction === "pass" ? "bg-pass text-white" : "border border-rule text-muted"}`}
          >
            Pass
          </button>
        </div>
      ) : null}
      {needle && !picked && !suggestions.length ? (
        <p className="mt-1 text-xs text-muted">No matching vote. You can only change something you already swiped.</p>
      ) : null}
      {error ? <p className="mt-1 text-xs text-pass">{error}</p> : null}
    </div>
  );
}
