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

const KIND_TABS: { id: BoardKind; label: string; on: string; noun: string; empty: string }[] = [
  { id: "recipes", label: "Recipes", on: "bg-terracotta text-white", noun: "Recipe", empty: "No votes yet. Get people on Like // Pass." },
  { id: "foods", label: "Foods", on: "bg-olive text-white", noun: "Food", empty: "No food votes yet. Swipe foods." },
  { id: "snacks", label: "Snacks", on: "bg-gold text-[#2A241F]", noun: "Snack", empty: "No snack votes yet. Swipe snacks." },
  { id: "cuisines", label: "Cuisine", on: "bg-ink text-white", noun: "Cuisine", empty: "No cuisine votes yet. Swipe cuisines." },
  { id: "drinks", label: "Drinks", on: "bg-[#C47B2A] text-white", noun: "Drink", empty: "No drink votes yet. Swipe drinks." },
  { id: "desserts", label: "Desserts", on: "bg-[#A45D6A] text-white", noun: "Dessert", empty: "No dessert votes yet. Swipe desserts." },
  { id: "sauces", label: "Sauces", on: "bg-[#9A4A32] text-white", noun: "Sauce", empty: "No sauce votes yet. Swipe sauces." },
];

function parseKind(value: string | null): BoardKind | null {
  return KIND_TABS.some((tab) => tab.id === value) ? (value as BoardKind) : null;
}

function boardQuery(kind: BoardKind, mode: VoteMode) {
  const params = new URLSearchParams();
  params.set("kind", kind);
  if (kind === "recipes" && mode !== "all") params.set("mode", mode);
  return `/board?${params}`;
}

export function LeaderboardPanel() {
  const router = useRouter();
  const search = useSearchParams();
  const [kind, setKind] = useState<BoardKind>(() => {
    if (typeof window === "undefined") return "recipes";
    return parseKind(new URLSearchParams(window.location.search).get("kind")) || "recipes";
  });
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

    function put(k: BoardKind, most: Row[], least: Row[]) {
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

  function selectKind(next: BoardKind) {
    setKind(next);
    router.replace(boardQuery(next, recipeMode), { scroll: false });
  }

  function selectMode(next: VoteMode) {
    setRecipeMode(next);
    setKind("recipes");
    router.replace(boardQuery("recipes", next), { scroll: false });
  }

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
  const meta = KIND_TABS.find((row) => row.id === kind) || KIND_TABS[0];
  const rows = tab === "most" ? mostByKind[kind] : leastByKind[kind];

  if (!ready) {
    return <PageLoading page="board" />;
  }

  return (
    <div className="pb-8">
      <p className="text-muted">Likes and passes from Like // Pass. Pick a deck, then most or least liked.</p>
      <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl border border-rule bg-card p-1">
        {KIND_TABS.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => selectKind(row.id)}
            className={`h-10 rounded-lg text-[11px] font-semibold sm:text-sm ${kind === row.id ? row.on : "text-muted"}`}
          >
            {row.label}
          </button>
        ))}
      </div>
      {kind === "recipes" ? (
        <div className="mt-3">
          <VoteModeBar mode={recipeMode} onMode={selectMode} />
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
        <p className="mt-5 text-muted">{meta.empty}</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-rule bg-card">
          <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-card text-xs font-semibold uppercase tracking-wide text-muted">
              <tr className="border-b border-rule">
                <th className="w-8 px-2 py-2">#</th>
                <th className="w-10 px-1 py-2" />
                <th className="px-2 py-2">{meta.noun}</th>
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
