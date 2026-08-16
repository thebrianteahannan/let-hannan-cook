"use client";

import { PointerEvent, useMemo, useState } from "react";
import { CookedStars } from "@/components/CookedStars";
import { RecipePhoto } from "@/components/RecipePhoto";
import { RecipeCostLine } from "@/components/RecipeReadout";
import { type CookedStarsInfo } from "@/lib/cooked-stars";
import { cookedWhen, formatCookedDay, groupCooked, variantRoot, versionLabel } from "@/lib/recipe-variants";
import type { RecipeCard } from "@/lib/types";

export type CookedRow = RecipeCard &
  CookedStarsInfo & {
    archivedAt: string;
    rank: number;
    missing: string[];
    cookCost: number;
    shopCost: number;
    bring?: { name: string; from: string }[];
    cooks?: string[];
    mine?: boolean;
    cookedOn?: string | null;
  };

function whenLabel(row: CookedRow) {
  return formatCookedDay(cookedWhen(row));
}

export function CookedRows({
  shown,
  all,
  dragId,
  want,
  canMark,
  onOpen,
  onRate,
  onToggleWant,
  onRemove,
  onHandlePointerDown,
  onHandlePointerMove,
  onHandlePointerUp,
  onHandlePointerCancel,
}: {
  shown: CookedRow[];
  all: boolean;
  dragId: number | null;
  want: Set<number>;
  canMark: boolean;
  onOpen: (row: CookedRow) => void;
  onRate: (id: number, stars: number) => void;
  onToggleWant: (id: number) => void;
  onRemove: (id: number) => void;
  onHandlePointerDown: (id: number, e: PointerEvent<HTMLSpanElement>) => void;
  onHandlePointerMove: (e: PointerEvent<HTMLSpanElement>) => void;
  onHandlePointerUp: () => void;
  onHandlePointerCancel: () => void;
}) {
  const groups = useMemo(() => groupCooked(shown), [shown]);
  const [openRoot, setOpenRoot] = useState<number | null>(null);

  return (
    <ol className="mt-5 divide-y divide-rule rounded-xl border border-rule bg-card">
      {groups.map((group) => {
        const row = group[0]!;
        if (group.length === 1) {
          return (
            <CookedLine
              key={row.id}
              row={row}
              all={all}
              dragId={dragId}
              want={want}
              canMark={canMark}
              onOpen={onOpen}
              onRate={onRate}
              onToggleWant={onToggleWant}
              onRemove={onRemove}
              onHandlePointerDown={onHandlePointerDown}
              onHandlePointerMove={onHandlePointerMove}
              onHandlePointerUp={onHandlePointerUp}
              onHandlePointerCancel={onHandlePointerCancel}
            />
          );
        }
        const root = variantRoot(row.parentId, row.id);
        const head = group.find((item) => !item.parentId) || row;
        const rank = Math.min(...group.map((item) => item.rank || 99999));
        const open = openRoot === root;
        return (
          <li key={root} className="p-2">
            <button type="button" onClick={() => setOpenRoot(open ? null : root)} className="flex w-full items-center gap-2 text-left">
              <span className="w-7 shrink-0 text-center font-semibold text-gold">{rank}</span>
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                <RecipePhoto title={head.title} cuisine={head.cuisine} imageUrl={row.imageUrl} compact />
              </div>
              <span className="min-w-0">
                <span className="block font-serif text-lg leading-tight">{head.title}</span>
                <span className="block text-xs text-muted">
                  {group.length} versions · last cooked {whenLabel(row)}
                </span>
              </span>
            </button>
            {open ? (
              <ul className="mt-2 space-y-2 border-t border-rule pt-2">
                {group.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 pl-7">
                    <div className="min-w-0 flex-1">
                      <button type="button" onClick={() => onOpen(item)} className="w-full text-left">
                        <span className="block font-serif text-base leading-tight">{versionLabel(item)}</span>
                        <span className="block text-xs text-muted">
                          {item.cooks?.length ? `${item.cooks.join(", ")} · ` : ""}
                          {whenLabel(item)} · {item.cookTimeMin} min
                        </span>
                        <RecipeCostLine cook={item.cookCost} shop={item.shopCost} />
                      </button>
                      <CookedStars
                        compact
                        myStars={item.myStars || 0}
                        starsAvg={item.starsAvg || 0}
                        starsN={item.starsN || 0}
                        onRate={(stars) => onRate(item.id, stars)}
                      />
                    </div>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      {canMark ? (
                        <button
                          type="button"
                          onClick={() => onToggleWant(item.id)}
                          className={`rounded-full px-2 py-1 text-xs font-semibold ${want.has(item.id) ? "bg-olive text-white" : "border border-rule"}`}
                        >
                          {want.has(item.id) ? "Cooking ✓" : "Cooking"}
                        </button>
                      ) : want.has(item.id) ? (
                        <span className="rounded-full bg-olive px-2 py-1 text-xs font-semibold text-white">Cooking ✓</span>
                      ) : null}
                      {item.mine ? (
                        <button type="button" onClick={() => onRemove(item.id)} className="text-sm font-semibold text-pass">
                          Remove
                        </button>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function CookedLine({
  row,
  all,
  dragId,
  want,
  canMark,
  onOpen,
  onRate,
  onToggleWant,
  onRemove,
  onHandlePointerDown,
  onHandlePointerMove,
  onHandlePointerUp,
  onHandlePointerCancel,
}: {
  row: CookedRow;
  all: boolean;
  dragId: number | null;
  want: Set<number>;
  canMark: boolean;
  onOpen: (row: CookedRow) => void;
  onRate: (id: number, stars: number) => void;
  onToggleWant: (id: number) => void;
  onRemove: (id: number) => void;
  onHandlePointerDown: (id: number, e: PointerEvent<HTMLSpanElement>) => void;
  onHandlePointerMove: (e: PointerEvent<HTMLSpanElement>) => void;
  onHandlePointerUp: () => void;
  onHandlePointerCancel: () => void;
}) {
  const note = row.variantNote?.trim();
  return (
    <li
      data-museum-id={row.id}
      className={`flex items-center gap-2 p-2 ${dragId === row.id ? "bg-olive/10" : ""}`}
    >
      <span
        onPointerDown={all ? (e) => onHandlePointerDown(row.id, e) : undefined}
        onPointerMove={all ? onHandlePointerMove : undefined}
        onPointerUp={all ? onHandlePointerUp : undefined}
        onPointerCancel={all ? onHandlePointerCancel : undefined}
        className={`w-7 shrink-0 select-none text-center font-semibold text-gold ${all ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
        aria-label={all ? `Rank ${row.rank}. Drag to reorder.` : `Rank ${row.rank}`}
      >
        {row.rank}
      </span>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => onOpen(row)} className="flex w-full items-center gap-2 text-left">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
            <RecipePhoto title={row.title} cuisine={row.cuisine} imageUrl={row.imageUrl} compact />
          </div>
          <span className="min-w-0">
            <span className="block font-serif text-lg leading-tight">{row.title}</span>
            <span className="block text-xs text-muted">
              {note ? `${note} · ` : ""}
              {row.cooks?.length ? `${row.cooks.join(", ")} · ` : ""}
              {whenLabel(row)} · {row.cuisine} · {row.cookTimeMin} min
            </span>
            <RecipeCostLine cook={row.cookCost} shop={row.shopCost} />
            {(row.missing || []).length ? (
              <span className="block text-xs text-pass">Missing: {row.missing.join(", ")}</span>
            ) : (
              <span className="block text-xs text-olive">You have everything in the latest pantry</span>
            )}
          </span>
        </button>
        <CookedStars
          compact
          myStars={row.myStars || 0}
          starsAvg={row.starsAvg || 0}
          starsN={row.starsN || 0}
          onRate={(stars) => onRate(row.id, stars)}
        />
      </div>
      <span className="flex shrink-0 flex-col items-end gap-1">
        {canMark ? (
          <button
            type="button"
            onClick={() => onToggleWant(row.id)}
            className={`rounded-full px-2 py-1 text-xs font-semibold ${want.has(row.id) ? "bg-olive text-white" : "border border-rule"}`}
          >
            {want.has(row.id) ? "Cooking ✓" : "Cooking"}
          </button>
        ) : want.has(row.id) ? (
          <span className="rounded-full bg-olive px-2 py-1 text-xs font-semibold text-white">Cooking ✓</span>
        ) : null}
        {row.mine ? (
          <button type="button" onClick={() => onRemove(row.id)} className="text-sm font-semibold text-pass">
            Remove
          </button>
        ) : null}
      </span>
    </li>
  );
}
