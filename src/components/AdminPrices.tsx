"use client";

import { FormEvent, useEffect, useState } from "react";
import { formatShopMoney } from "@/lib/shop-prices";

type Flag = {
  name: string;
  aisle: string;
  quantity: number;
  unit: string;
  cost: number;
  source: "override" | "receipt" | "estimate";
  recipe: string;
  recipes: number;
  override: number | null;
};

type Override = { name: string; price: number };

export function AdminPrices() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [overrides, setOverrides] = useState<Override[]>([]);
  const [flagAt, setFlagAt] = useState(8);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function load() {
    const res = await fetch("/api/cook/prices");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load prices");
    setFlags(data.flags || []);
    setOverrides(data.overrides || []);
    if (typeof data.flagAt === "number") setFlagAt(data.flagAt);
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load prices"));
  }, []);

  async function send(method: string, body: object, name: string) {
    setError("");
    setBusy(name);
    try {
      const res = await fetch("/api/cook/prices", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setFlags(data.flags || []);
      setOverrides(data.overrides || []);
      setDraft((cur) => {
        const next = { ...cur };
        delete next[name];
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy("");
    }
  }

  function onSet(e: FormEvent, name: string) {
    e.preventDefault();
    const price = Number(draft[name]);
    void send("POST", { name, price }, name);
  }

  return (
    <section className="rounded-2xl border border-rule bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">Mispriced items</p>
      <p className="mt-1 text-sm text-muted">
        Highest first. Anything at {formatShopMoney(flagAt)} or more is usually a unit mix-up or a bad receipt match. Set what one grocery buy costs and the estimate uses that.
      </p>
      {error ? <p className="mt-2 text-sm text-pass">{error}</p> : null}
      {!flags.length ? (
        <p className="mt-3 text-sm text-muted">Nothing looks wildly high right now.</p>
      ) : (
        <ul className="mt-3 divide-y divide-rule">
          {flags.map((row) => (
            <li key={row.name} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-semibold capitalize">{row.name}</p>
                <p className="shrink-0 font-semibold text-pass">{formatShopMoney(row.cost)}</p>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {row.quantity} {row.unit} · {row.source}
                {row.recipe ? ` · ${row.recipe}` : ""}
                {row.recipes > 1 ? ` · ${row.recipes} recipes` : ""}
              </p>
              <form onSubmit={(e) => onSet(e, row.name)} className="mt-2 flex gap-2">
                <input
                  value={draft[row.name] ?? ""}
                  onChange={(e) => setDraft((cur) => ({ ...cur, [row.name]: e.target.value.replace(/[^\d.]/g, "") }))}
                  inputMode="decimal"
                  placeholder="House $"
                  className="h-10 w-24 rounded-xl border border-rule bg-cream px-2 text-center text-sm"
                />
                <button
                  type="submit"
                  disabled={busy === row.name || !draft[row.name]}
                  className="h-10 rounded-xl bg-olive px-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Set
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      {overrides.length ? (
        <div className="mt-5 border-t border-rule pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-olive">House prices you set</p>
          <ul className="mt-2 divide-y divide-rule">
            {overrides.map((row) => (
              <li key={row.name} className="flex items-center justify-between gap-2 py-2">
                <p className="text-sm capitalize">
                  {row.name} · {formatShopMoney(row.price)}
                </p>
                <button
                  type="button"
                  disabled={busy === row.name}
                  onClick={() => void send("DELETE", { name: row.name }, row.name)}
                  className="text-xs font-semibold text-pass"
                >
                  Clear
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
