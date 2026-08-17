"use client";

import { useEffect, useState } from "react";
import { formatShopMoney } from "@/lib/shop-prices";

type Swap = {
  fromId: number;
  fromTitle: string;
  fromSnapshotId: number | null;
  fromCookOn: string;
  fromShop: number;
  toId: number;
  toTitle: string;
  toShop: number;
  save: number;
  weekAfter: number;
};

type Status = {
  budget: number;
  spent: number;
  over: number;
  under: number;
  swaps: Swap[];
};

export function WeekBudgetBar({
  nights,
  canMark,
  onSwapped,
}: {
  nights: string;
  canMark: boolean;
  onSwapped: () => void;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(0);

  async function load() {
    const res = await fetch("/api/pantry/budget");
    if (!res.ok) return;
    const data = await res.json();
    setStatus({
      budget: data.budget || 0,
      spent: data.spent || 0,
      over: data.over || 0,
      under: data.under || 0,
      swaps: data.swaps || [],
    });
  }

  useEffect(() => {
    void load();
  }, [nights]);

  async function swap(row: Swap) {
    setError("");
    setBusy(row.toId);
    try {
      const res = await fetch("/api/pantry/budget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromId: row.fromId, fromSnapshotId: row.fromSnapshotId, toId: row.toId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not switch");
      setStatus({
        budget: data.budget || 0,
        spent: data.spent || 0,
        over: data.over || 0,
        under: data.under || 0,
        swaps: data.swaps || [],
      });
      onSwapped();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not switch");
    } finally {
      setBusy(0);
    }
  }

  if (!status || status.budget <= 0) return null;
  const pct = Math.min(100, Math.round((status.spent / status.budget) * 100));
  const over = status.over > 0;

  return (
    <section className="mt-4 rounded-2xl border border-rule bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">This week</p>
      <p className="mt-1 text-sm">
        About <span className="font-semibold">{formatShopMoney(status.spent)}</span> of {formatShopMoney(status.budget)} for dishes on the calendar.
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream">
        <div className={`h-full ${over ? "bg-pass" : "bg-olive"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mt-2 text-sm ${over ? "text-pass" : "text-olive"}`}>
        {over ? `${formatShopMoney(status.over)} over` : status.spent === 0 ? "Nothing dated yet this week." : `${formatShopMoney(status.under)} under`}
      </p>
      {over && status.swaps.length ? (
        <ul className="mt-3 space-y-2">
          {status.swaps.map((row) => (
            <li key={`${row.fromId}-${row.toId}`} className="rounded-xl border border-rule bg-cream px-3 py-2">
              <p className="text-sm">
                Switch <span className="font-semibold">{row.fromTitle}</span> ({formatShopMoney(row.fromShop)}) for{" "}
                <span className="font-semibold">{row.toTitle}</span> ({formatShopMoney(row.toShop)})
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Saves about {formatShopMoney(row.save)}
                {row.weekAfter <= status.budget ? " · gets the week under" : ""}
              </p>
              {canMark ? (
                <button
                  type="button"
                  disabled={busy === row.toId}
                  onClick={() => void swap(row)}
                  className="mt-2 h-9 rounded-lg bg-olive px-3 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {busy === row.toId ? "Switching…" : "Switch"}
                </button>
              ) : (
                <p className="mt-1 text-xs text-muted">A house admin can make the switch.</p>
              )}
            </li>
          ))}
        </ul>
      ) : over ? (
        <p className="mt-2 text-sm text-muted">No cheaper swap looks like it would close the gap right now.</p>
      ) : null}
      {error ? <p className="mt-2 text-sm text-pass">{error}</p> : null}
    </section>
  );
}
