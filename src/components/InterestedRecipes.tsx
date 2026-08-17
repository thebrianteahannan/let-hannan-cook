"use client";

import { useMemo, useState } from "react";
import { CookDayChips } from "@/components/CookDayChips";
import { RecipePhoto } from "@/components/RecipePhoto";
import { RecipeCostLine, RecipeReadout } from "@/components/RecipeReadout";
import { useKeepSpot } from "@/lib/keep-spot";
import type { InterestedEntry } from "@/lib/types";

const GROUP_ORDER = ["museum", "recipes", "pantry"] as const;
const GROUP_LABEL: Record<(typeof GROUP_ORDER)[number], string> = {
  museum: "Cooked",
  recipes: "Recipes",
  pantry: "Pantry",
};

export function InterestedRecipes({
  recipes,
  busy,
  onToggle,
  onCookDay,
  onMove,
  canMark = false,
  showTitle = true,
  section = "menu",
}: {
  recipes: InterestedEntry[];
  busy: boolean;
  onToggle: (id: number, snapshotId: number | null) => void;
  onCookDay?: (id: number, snapshotId: number | null, cookOn: string | null) => void;
  onMove?: (id: number, snapshotId: number | null, onMenu: boolean) => void;
  canMark?: boolean;
  showTitle?: boolean;
  section?: "interested" | "menu";
}) {
  const [detail, setDetail] = useState<InterestedEntry | null>(null);
  useKeepSpot(Boolean(detail));
  const open = detail
    ? recipes.find((r) => r.id === detail.id && r.snapshotId === detail.snapshotId) || detail
    : null;

  const groups = useMemo(() => {
    const byKey = new Map<string, InterestedEntry[]>();
    for (const row of recipes) {
      const key = GROUP_LABEL[row.source] ? row.source : row.snapshotId == null ? "recipes" : "pantry";
      const list = byKey.get(key) || [];
      list.push(row);
      byKey.set(key, list);
    }
    return GROUP_ORDER.filter((key) => byKey.has(key)).map((key) => ({ key, recipes: byKey.get(key) || [] }));
  }, [recipes]);

  return (
    <>
    <section hidden={Boolean(open)} className="mt-5">
      {showTitle ? <h2 className="font-serif text-2xl">Menu</h2> : null}
      {!recipes.length ? (
        <p className="mt-3 text-sm text-muted">
          {section === "interested"
            ? canMark
              ? "Tap Menu+ on Recipes, Cooked, or Ideas. Then move a dish to On the menu when you will make it."
              : "When a house admin taps Menu+, those recipes wait here until someone moves them to On the menu."
            : canMark
              ? "Move a dish here from Interested when you will make it."
              : "Dishes the house is actually going to make."}
        </p>
      ) : (
        <div className="mt-3 space-y-5">
          {groups.map((group) => (
            <div key={group.key}>
              <p className="text-xs font-semibold uppercase tracking-wide text-olive">
                {GROUP_LABEL[group.key]}
              </p>
              <ul className="mt-2 divide-y divide-rule rounded-xl border border-rule bg-card">
                {group.recipes.map((row) => (
                  <li key={`${row.snapshotId || "none"}-${row.id}`} className="p-2">
                    <div className="flex gap-3">
                    <button type="button" onClick={() => setDetail(row)} className="flex min-w-0 flex-1 gap-3 text-left">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                        <RecipePhoto title={row.title} cuisine={row.cuisine} imageUrl={row.imageUrl} compact />
                      </div>
                      <div className="min-w-0">
                        <p className="font-serif text-lg leading-tight">{row.title}</p>
                        <p className="text-xs text-muted">
                          {row.cookTimeMin} min · {row.cuisine}
                        </p>
                        <RecipeCostLine cook={row.cookCost} shop={row.shopCost} />
                        {row.shares?.length ? (
                          <p className="text-xs text-muted">
                            {row.shares.map((share) => `${share.name} ${share.pct}%`).join(" · ")}
                            {row.togetherPct != null ? (
                              <>
                                {" · "}
                                <span className="text-olive">Together {row.togetherPct}%</span>
                              </>
                            ) : null}
                          </p>
                        ) : null}
                        {row.allergy ? (
                          <p className="text-xs text-pass">
                            Skip for {row.allergy.person} — allergic to {row.allergy.allergen}
                          </p>
                        ) : null}
                        {(row.missing || []).length ? (
                          <p className="text-xs text-pass">Missing: {row.missing.join(", ")}</p>
                        ) : (
                          <p className="text-xs text-olive">You have everything in the latest pantry</p>
                        )}
                      </div>
                    </button>
                    {canMark ? (
                    <span className="flex shrink-0 flex-col gap-1 self-center">
                    {onMove ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onMove(row.id, row.snapshotId, section !== "menu")}
                      className="text-sm font-semibold text-olive"
                    >
                      {section === "menu" ? "Interested" : "On the menu"}
                    </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onToggle(row.id, row.snapshotId)}
                      className="text-sm font-semibold text-pass"
                    >
                      Remove
                    </button>
                    </span>
                    ) : null}
                    </div>
                    {onCookDay && section === "menu" ? (
                      <CookDayChips cookOn={row.cookOn} onPick={(date) => onCookDay(row.id, row.snapshotId, date)} />
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
    {open ? (
      <RecipeReadout
        recipe={open}
        match={{
          have: [],
          missing: open.missing || [],
          canMake: !(open.missing || []).length,
          cookCost: open.cookCost,
          shopCost: open.shopCost,
          bring: open.bring,
          allergy: open.allergy,
          skipped: open.skipped,
          lines: open.lines,
        }}
        interested={recipes.some((r) => r.id === open.id && r.snapshotId === open.snapshotId)}
        onBack={() => setDetail(null)}
        onToggle={canMark ? () => onToggle(open.id, open.snapshotId) : undefined}
        onRecipeChange={(next) => setDetail((cur) => (cur ? { ...cur, ...next } : cur))}
      />
    ) : null}
    </>
  );
}
