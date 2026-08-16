"use client";

import { Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LeaderboardPanel } from "@/components/LeaderboardPanel";
import { VoteDeck } from "@/components/VoteDeck";

function VoteTabs() {
  const router = useRouter();
  const search = useSearchParams();
  const view = search.get("view") === "swipe" ? "swipe" : "board";

  const setView = useCallback(
    (next: "board" | "swipe") => {
      const params = new URLSearchParams(search.toString());
      params.set("view", next);
      router.replace(`/deck?${params.toString()}`, { scroll: false });
    },
    [router, search],
  );

  return (
    <main className="mx-auto max-w-2xl px-3 pt-3">
      <div className="mb-3 flex rounded-xl border border-rule bg-card p-1">
        <button
          type="button"
          onClick={() => setView("board")}
          className={`h-10 flex-1 rounded-lg text-sm font-semibold ${view === "board" ? "bg-terracotta text-white" : "text-muted"}`}
        >
          Leaderboards
        </button>
        <button
          type="button"
          onClick={() => setView("swipe")}
          className={`h-10 flex-1 rounded-lg text-sm font-semibold ${view === "swipe" ? "bg-olive text-white" : "text-muted"}`}
        >
          Swipe
        </button>
      </div>
      <div className={view === "board" ? "" : "hidden"}>
        <LeaderboardPanel />
      </div>
      <div className={view === "swipe" ? "" : "hidden"}>
        <VoteDeck />
      </div>
    </main>
  );
}

export default function DeckPage() {
  return (
    <Suspense fallback={null}>
      <VoteTabs />
    </Suspense>
  );
}
