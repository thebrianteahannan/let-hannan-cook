"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageLoading } from "@/components/PageLoading";
import { RecipePhoto } from "@/components/RecipePhoto";
import { VoteModeBar } from "@/components/VoteModeBar";
import { isVoteMode, type VoteMode } from "@/lib/vote-mode-info";

type Row = {
  id: number;
  title: string;
  imagePath: string;
  imageUrl: string;
  cuisine: string;
  likes: number;
  passes: number;
  ratio: number;
  likedBy: string[];
  passedBy: string[];
};

type BoardKind = "recipes" | "foods" | "snacks" | "cuisines" | "drinks" | "desserts" | "sauces";

const KINDS: BoardKind[] = ["recipes", "foods", "snacks", "cuisines", "drinks", "desserts", "sauces"];

function parseKind(value: string | null): BoardKind | null {
  return value === "recipes" || value === "foods" || value === "snacks" || value === "cuisines" || value === "drinks" || value === "desserts" || value === "sauces"
    ? value
    : null;
}

export function LeaderboardPanel() {
  const router = useRouter();
  const search = useSearchParams();
  const [kind, setKind] = useState<BoardKind>("recipes");
  const [recipeMode, setRecipeMode] = useState<VoteMode>(() => {
    if (typeof window === "undefined") return "all";
    const raw = new URLSearchParams(window.location.search).get("mode") || "";
    return isVoteMode(raw) ? raw : "all";
  });
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<"most" | "least">("most");
  const [recipeMost, setRecipeMost] = useState<Row[]>([]);
  const [recipeLeast, setRecipeLeast] = useState<Row[]>([]);
  const [foodMost, setFoodMost] = useState<Row[]>([]);
  const [foodLeast, setFoodLeast] = useState<Row[]>([]);
  const [snackMost, setSnackMost] = useState<Row[]>([]);
  const [snackLeast, setSnackLeast] = useState<Row[]>([]);
  const [cuisineMost, setCuisineMost] = useState<Row[]>([]);
  const [cuisineLeast, setCuisineLeast] = useState<Row[]>([]);
  const [drinkMost, setDrinkMost] = useState<Row[]>([]);
  const [drinkLeast, setDrinkLeast] = useState<Row[]>([]);
  const [dessertMost, setDessertMost] = useState<Row[]>([]);
  const [dessertLeast, setDessertLeast] = useState<Row[]>([]);
  const [sauceMost, setSauceMost] = useState<Row[]>([]);
  const [sauceLeast, setSauceLeast] = useState<Row[]>([]);

  useEffect(() => {
    let alive = true;
    let picked = false;
    const mostSoFar: Partial<Record<BoardKind, Row[]>> = {};

    function put(k: BoardKind, most: Row[], least: Row[]) {
      mostSoFar[k] = most;
      if (k === "recipes") {
        setRecipeMost(most);
        setRecipeLeast(least);
      } else if (k === "foods") {
        setFoodMost(most);
        setFoodLeast(least);
      } else if (k === "snacks") {
        setSnackMost(most);
        setSnackLeast(least);
      } else if (k === "cuisines") {
        setCuisineMost(most);
        setCuisineLeast(least);
      } else if (k === "drinks") {
        setDrinkMost(most);
        setDrinkLeast(least);
      } else if (k === "desserts") {
        setDessertMost(most);
        setDessertLeast(least);
      } else {
        setSauceMost(most);
        setSauceLeast(least);
      }
      setReady(true);
      if (picked) return;
      const want = parseKind(new URLSearchParams(window.location.search).get("kind"));
      if (want && k === want) {
        setKind(want);
        picked = true;
      } else if (!want && most.length) {
        setKind(k);
        picked = true;
      }
    }

    async function loadOne(k: BoardKind, url: string) {
      const res = await fetch(url);
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      if (!res.ok || !alive) return;
      const data = await res.json();
      if (!alive) return;
      put(k, data.most || [], data.least || []);
    }

    async function load() {
      await Promise.all([
        loadOne("recipes", `/api/board?mode=${encodeURIComponent(recipeMode)}`),
        loadOne("foods", "/api/foods/board"),
        loadOne("snacks", "/api/snacks/board"),
        loadOne("cuisines", "/api/categories/board"),
        loadOne("drinks", "/api/drinks/board"),
        loadOne("desserts", "/api/desserts/board"),
        loadOne("sauces", "/api/sauces/board"),
      ]);
    }

    void load();
    const t = window.setInterval(() => void load(), 4000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [recipeMode, router]);

  useEffect(() => {
    const want = parseKind(search.get("kind"));
    if (want) setKind(want);
    const raw = search.get("mode") || "";
    if (isVoteMode(raw)) setRecipeMode(raw);
  }, [search]);

  const mostByKind: Record<BoardKind, Row[]> = {
    recipes: recipeMost,
    foods: foodMost,
    snacks: snackMost,
    cuisines: cuisineMost,
    drinks: drinkMost,
    desserts: dessertMost,
    sauces: sauceMost,
  };
  const leastByKind: Record<BoardKind, Row[]> = {
    recipes: recipeLeast,
    foods: foodLeast,
    snacks: snackLeast,
    cuisines: cuisineLeast,
    drinks: drinkLeast,
    desserts: dessertLeast,
    sauces: sauceLeast,
  };
  const openKinds = KINDS.filter((k) => mostByKind[k].length);
  const most = mostByKind[kind];
  const least = leastByKind[kind];
  const rows = tab === "most" ? most : least;
  const noun =
    kind === "recipes"
      ? "Recipe"
      : kind === "foods"
        ? "Food"
        : kind === "snacks"
          ? "Snack"
          : kind === "cuisines"
            ? "Cuisine"
            : kind === "desserts"
              ? "Dessert"
              : kind === "sauces"
                ? "Sauce"
                : "Drink";

  if (!ready) {
    return <PageLoading page="board" />;
  }

  return (
    <div className="pb-8">
      <p className="text-muted">
        {kind === "recipes"
          ? recipeMode === "all"
            ? "Live likes and passes for this week's catalog."
            : `How the house feels about ${recipeMode} this week.`
          : kind === "foods"
            ? "Who likes which foods — standing house votes."
            : kind === "snacks"
              ? "Who likes which snacks — standing house votes."
              : kind === "cuisines"
                ? "Who likes which cuisines — standing house votes."
                : kind === "desserts"
                  ? "Who likes which desserts — standing house votes."
                  : kind === "sauces"
                    ? "Who likes which sauces — standing house votes."
                    : "Who likes which drinks — standing house votes."}
      </p>
      {kind === "recipes" ? <VoteModeBar mode={recipeMode} onMode={setRecipeMode} /> : null}
      {openKinds.length > 1 ? (
        <div className="mt-4 flex flex-wrap gap-1 rounded-xl border border-rule bg-card p-1">
          {openKinds.includes("recipes") ? (
            <button
              type="button"
              onClick={() => setKind("recipes")}
              className={`h-10 min-w-[4.5rem] flex-1 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "recipes" ? "bg-terracotta text-white" : "text-muted"}`}
            >
              Recipes
            </button>
          ) : null}
          {openKinds.includes("foods") ? (
            <button
              type="button"
              onClick={() => setKind("foods")}
              className={`h-10 min-w-[4.5rem] flex-1 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "foods" ? "bg-olive text-white" : "text-muted"}`}
            >
              Foods
            </button>
          ) : null}
          {openKinds.includes("snacks") ? (
            <button
              type="button"
              onClick={() => setKind("snacks")}
              className={`h-10 min-w-[4.5rem] flex-1 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "snacks" ? "bg-gold text-[#2A241F]" : "text-muted"}`}
            >
              Snacks
            </button>
          ) : null}
          {openKinds.includes("cuisines") ? (
            <button
              type="button"
              onClick={() => setKind("cuisines")}
              className={`h-10 min-w-[4.5rem] flex-1 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "cuisines" ? "bg-ink text-white" : "text-muted"}`}
            >
              Cuisine
            </button>
          ) : null}
          {openKinds.includes("drinks") ? (
            <button
              type="button"
              onClick={() => setKind("drinks")}
              className={`h-10 min-w-[4.5rem] flex-1 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "drinks" ? "bg-[#C47B2A] text-white" : "text-muted"}`}
            >
              Drinks
            </button>
          ) : null}
          {openKinds.includes("desserts") ? (
            <button
              type="button"
              onClick={() => setKind("desserts")}
              className={`h-10 min-w-[4.5rem] flex-1 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "desserts" ? "bg-[#A45D6A] text-white" : "text-muted"}`}
            >
              Desserts
            </button>
          ) : null}
          {openKinds.includes("sauces") ? (
            <button
              type="button"
              onClick={() => setKind("sauces")}
              className={`h-10 min-w-[4.5rem] flex-1 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === "sauces" ? "bg-[#9A4A32] text-white" : "text-muted"}`}
            >
              Sauces
            </button>
          ) : null}
        </div>
      ) : null}
      <div className="mt-3 flex rounded-xl border border-rule bg-card p-1">
        <button
          type="button"
          onClick={() => setTab("most")}
          className={`h-10 flex-1 rounded-lg text-sm font-semibold ${tab === "most" ? "bg-terracotta text-white" : "text-muted"}`}
        >
          Most liked
        </button>
        <button
          type="button"
          onClick={() => setTab("least")}
          className={`h-10 flex-1 rounded-lg text-sm font-semibold ${tab === "least" ? "bg-olive text-white" : "text-muted"}`}
        >
          Least liked
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="mt-5 text-muted">
          {kind === "recipes"
            ? "No votes yet. Get people on Vote."
            : kind === "foods"
              ? "No food votes yet. Swipe foods on Vote."
              : kind === "snacks"
                ? "No snack votes yet. Swipe snacks on Vote."
                : kind === "cuisines"
                  ? "No cuisine votes yet. Swipe cuisines on Vote."
                  : kind === "desserts"
                    ? "No dessert votes yet. Swipe desserts on Vote."
                    : kind === "sauces"
                      ? "No sauce votes yet. Swipe sauces on Vote."
                      : "No drink votes yet. Swipe drinks on Vote."}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-rule bg-card">
          <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-card text-xs font-semibold uppercase tracking-wide text-muted">
              <tr className="border-b border-rule">
                <th className="w-8 px-2 py-2">#</th>
                <th className="w-10 px-1 py-2" />
                <th className="px-2 py-2">{noun}</th>
                <th className="w-12 px-2 py-2 text-right">Like</th>
                <th className="w-12 px-2 py-2 text-right">Pass</th>
                <th className="w-12 px-2 py-2 text-right">%</th>
                <th className="px-2 py-2">Who</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.id} className="border-b border-rule last:border-b-0">
                  <td className="px-2 py-1.5 font-semibold text-gold">{i + 1}</td>
                  <td className="px-1 py-1.5">
                    <div className="h-9 w-9 overflow-hidden rounded">
                      <RecipePhoto title={row.title} cuisine={row.cuisine} imageUrl={row.imageUrl} compact />
                    </div>
                  </td>
                  <td className="max-w-[10rem] truncate px-2 py-1.5 font-serif text-base capitalize">{row.title}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{row.likes}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{row.passes}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{Math.round(row.ratio * 100)}</td>
                  <td className="max-w-[8rem] truncate px-2 py-1.5 text-xs text-muted">
                    {(tab === "most" ? row.likedBy : row.passedBy).join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
