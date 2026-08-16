"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CookingCalendar } from "@/components/CookingCalendar";
import { EatingBar } from "@/components/EatingBar";
import { InterestedRecipes } from "@/components/InterestedRecipes";
import { PageLoading } from "@/components/PageLoading";
import { readCookingCache, watchCookingCache, writeCookingCache } from "@/lib/cooking-cache";
import type { InterestedEntry } from "@/lib/types";

export default function CookingPage() {
  const router = useRouter();
  const cached = useSyncExternalStore(watchCookingCache, readCookingCache, () => null);
  const [recipes, setRecipes] = useState<InterestedEntry[] | null>(null);
  const [canMark, setCanMark] = useState(false);
  const [calendar, setCalendar] = useState(false);
  const [eating, setEating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/pantry/interested");
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    const next = (data.recipes || []) as InterestedEntry[];
    setRecipes(next);
    writeCookingCache(next);
    setCanMark(Boolean(data.canMark));
  }

  useEffect(() => {
    void load();
  }, [router]);

  async function toggle(id: number, snapshotId: number | null) {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/pantry/interested", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipeId: id, snapshotId }),
      });
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Could not update");
      }
      setRecipes((prev) => {
        const next = (prev ?? cached ?? []).filter((r) => !(r.id === id && r.snapshotId === snapshotId));
        writeCookingCache(next);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update");
    } finally {
      setBusy(false);
    }
  }

  async function setDay(id: number, snapshotId: number | null, cookOn: string | null) {
    setError("");
    setRecipes((prev) => {
      const next = (prev ?? cached ?? []).map((row) => (row.id === id && row.snapshotId === snapshotId ? { ...row, cookOn } : row));
      writeCookingCache(next);
      return next;
    });
    const res = await fetch("/api/pantry/interested", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: id, snapshotId, cookOn }),
    });
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not set the day");
    if (data.recipe) {
      setRecipes((prev) => {
        const next = (prev ?? cached ?? []).map((row) => (row.id === id && row.snapshotId === snapshotId ? { ...row, ...data.recipe } : row));
        writeCookingCache(next);
        return next;
      });
    }
  }

  const list = recipes ?? cached;
  if (!list) {
    return <PageLoading page="cooking" />;
  }

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">Cooking</h1>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setEating((on) => !on)}
            aria-label={eating ? "Hide eating preferences" : "Eating preferences"}
            aria-pressed={eating}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${eating ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="9" cy="8" r="2.2" />
              <path d="M5.4 15c.5-2.2 1.9-3.4 3.6-3.4s3.1 1.2 3.6 3.4" />
              <circle cx="16.2" cy="8.4" r="1.8" />
              <path d="M13.4 15c.4-1.8 1.5-2.8 2.8-2.8 1.3 0 2.4 1 2.8 2.8" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setCalendar((on) => !on)}
            aria-label={calendar ? "Back to cooking list" : "This week's calendar"}
            aria-pressed={calendar}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${calendar ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="4" y="5" width="16" height="15" rx="2" />
              <path d="M8 3v4M16 3v4M4 10h16" />
            </svg>
          </button>
        </div>
      </div>
      <p className="mt-1 text-muted">
        {calendar
          ? "Plan which night we cook each dish, from today forward."
          : canMark
            ? "Recipes we are cooking. Tap Mon–Sun to put one on a night. Who's eating changes which dishes are safe tonight."
            : "Recipes the house is cooking. Tap Mon–Sun to put one on a night. Who's eating changes which dishes are safe tonight."}
      </p>
      {eating ? <EatingBar onChange={() => void load()} /> : null}
      {calendar ? (
        <CookingCalendar
          recipes={list}
          onAssign={(id, snapshotId, cookOn) => void setDay(id, snapshotId, cookOn).catch((err) => setError(err instanceof Error ? err.message : "Could not set the day"))}
        />
      ) : (
        <InterestedRecipes
          recipes={list}
          busy={busy}
          canMark={canMark}
          onToggle={(id, snapshotId) => void toggle(id, snapshotId)}
          onCookDay={(id, snapshotId, cookOn) => void setDay(id, snapshotId, cookOn).catch((err) => setError(err instanceof Error ? err.message : "Could not set the day"))}
          showTitle={false}
        />
      )}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
  );
}
