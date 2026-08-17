"use client";

import { FormEvent, KeyboardEvent, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { RecipePhoto } from "@/components/RecipePhoto";
import { PageLoading } from "@/components/PageLoading";
import { formatQty } from "@/lib/format";
import { estimateLine, estimateStores, formatShopDollars, formatShopMoney, setHousePrices, SHOP_STORES } from "@/lib/shop-prices";
import { asShoppingHome, loadShoppingHome, readShoppingCache, watchShoppingCache, writeShoppingCache, type ShoppingHome } from "@/lib/shopping-cache";

const STORE_SHORT: Record<(typeof SHOP_STORES)[number]["id"], string> = {
  publix: "PUBLIX",
  target: "TARGET",
  walmart: "WALMART",
  "winn-dixie": "WINN",
  aldi: "ALDI",
};

const AISLE_LOOK: Record<string, string> = {
  produce: "mediterranean",
  dairy: "french",
  meat: "american",
  pantry: "italian",
  spices: "indian",
  other: "other",
};

const AISLE_ORDER = ["produce", "meat", "dairy", "pantry", "spices", "other"];

function fromPayload(data: unknown, fallback?: ShoppingHome | null) {
  const home = asShoppingHome(data);
  if (!home) return null;
  const raw = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  if (typeof raw.canAdd !== "boolean" && fallback) return { ...home, canAdd: fallback.canAdd };
  return home;
}

export default function ShoppingPage() {
  const router = useRouter();
  const cached = useSyncExternalStore(watchShoppingCache, readShoppingCache, () => null);
  const [home, setHome] = useState<ShoppingHome | null>(null);
  const [draft, setDraft] = useState("");
  const [highlight, setHighlight] = useState(-1);
  const [error, setError] = useState("");
  const [sources, setSources] = useState(false);
  const [costOpen, setCostOpen] = useState(false);
  const data = home ?? cached;
  const items = data?.items ?? [];
  const catalog = data?.catalog || [];
  const paid = data?.paid || [];
  const canAdd = Boolean(data?.canAdd);

  function apply(next: ShoppingHome) {
    setHousePrices(next.house);
    setHome(next);
    writeShoppingCache(next);
  }

  useEffect(() => {
    if (cached && !home) setHousePrices(cached.house);
  }, [cached, home]);

  useEffect(() => {
    void loadShoppingHome().then((result) => {
      if (result === "unauthorized") {
        router.replace("/");
        return;
      }
      if (result) {
        setHousePrices(result.house);
        setHome(result);
      }
    });
  }, [router]);

  const have = new Set((items || []).map((i) => i.name.toLowerCase()));
  const suggestions = useMemo(() => {
    const needle = draft.trim().toLowerCase();
    if (!needle) return [];
    return catalog
      .filter((c) => !have.has(c.name.toLowerCase()) && c.name.toLowerCase().includes(needle))
      .sort((a, b) => Number(b.name.startsWith(needle)) - Number(a.name.startsWith(needle)) || a.name.localeCompare(b.name))
      .slice(0, 8);
  }, [catalog, draft, items]);

  async function send(method: string, body: object) {
    setError("");
    const res = await fetch("/api/shopping", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    const bodyData = await res.json();
    if (!res.ok) throw new Error(bodyData.error || "Could not update the list");
    const next = fromPayload(bodyData, home ?? cached);
    if (next) apply(next);
  }

  async function addItem(raw: string) {
    const name = raw.trim();
    if (!name) return;
    try {
      await send("POST", { name });
      setDraft("");
      setHighlight(-1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add item");
    }
  }

  function onAdd(e: FormEvent) {
    e.preventDefault();
    void addItem(highlight >= 0 && suggestions[highlight] ? suggestions[highlight].name : draft);
  }

  function onDraftKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? suggestions.length - 1 : h - 1));
    } else if (e.key === "Escape") {
      setHighlight(-1);
    }
  }

  if (!data) {
    return <PageLoading page="shopping" />;
  }

  const aisles = AISLE_ORDER.filter((aisle) => items.some((i) => i.aisle === aisle));
  const left = items.filter((i) => !i.checked).length;
  const stores = estimateStores(items, paid);
  const cheapest = stores.find((row) => row.cheapest);

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl">Shopping</h1>
        <div className="flex shrink-0 gap-1">
          {left ? (
            <button
              type="button"
              onClick={() => {
                setCostOpen((on) => !on);
                setSources(false);
              }}
              aria-label="Estimated cost"
              aria-expanded={costOpen}
              className={`grid h-10 w-10 place-items-center rounded-xl border text-lg font-semibold ${costOpen ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
            >
              $
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setSources((on) => !on);
              setCostOpen(false);
            }}
            aria-label="Sources"
            aria-expanded={sources}
            className={`grid h-10 w-10 place-items-center rounded-xl border ${sources ? "border-olive bg-olive text-white" : "border-rule bg-card text-muted"}`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M6 4.5h9.5A2.5 2.5 0 0 1 18 7v13.5H8A2 2 0 0 1 6 18.5v-14Z" />
              <path d="M6 18.5A2 2 0 0 1 8 16.5h10" />
              <path d="M9 8.5h6M9 12h6" />
            </svg>
          </button>
        </div>
      </div>
      {sources ? (
        <section className="mt-4 rounded-xl border border-rule bg-card p-3">
          <h2 className="font-serif text-2xl">Sources</h2>
          <p className="mt-2 text-sm">
            These start from prices on receipts you upload in Admin. Missing items still use a house estimate, then we scale it for how those five Florida stores usually compare: Aldi lowest, then Walmart, Target, Winn Dixie, and Publix highest. Nothing is scraped or pulled from a store API.
          </p>
          <p className="mt-2 text-sm">
            Each item prefers the latest matching receipt price from that store. If we only have another store’s receipt, we scale from there.
          </p>
          <p className="mt-2 text-sm text-muted">
            The green cell is the cheapest estimate on that row. Treat the totals as a ballpark for which store to try first.
          </p>
        </section>
      ) : null}

      {canAdd ? (
      <form onSubmit={onAdd} className="relative mt-5 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setHighlight(-1);
            }}
            onKeyDown={onDraftKey}
            placeholder="Add something else"
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-rule bg-card px-3 text-sm"
          />
          {suggestions.length ? (
            <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-rule bg-card shadow-sm">
              {suggestions.map((item, i) => (
                <li key={item.name}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => void addItem(item.name)}
                    className={`flex w-full items-center gap-2 px-2 py-2 text-left ${i === highlight ? "bg-olive/15" : ""}`}
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                      <RecipePhoto title={item.name} cuisine={AISLE_LOOK[item.aisle] || "other"} imageUrl={item.imageUrl} compact />
                    </div>
                    <span className="min-w-0">
                      <span className="block text-sm capitalize">{item.name}</span>
                      <span className="block text-xs capitalize text-muted">{item.aisle}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <button type="submit" className="h-11 rounded-xl bg-olive px-3 text-sm font-semibold text-white">
          Add
        </button>
      </form>
      ) : null}

      {left && costOpen ? (
        <section className="mt-5 rounded-xl border border-rule bg-card p-3">
          <h2 className="font-serif text-2xl">Estimated cost</h2>
          <p className="mt-1 text-xs text-muted">Receipt prices when we have them, otherwise a ballpark. Not a live quote.</p>
          <ul className="mt-3 divide-y divide-rule">
            {stores.map((row) => (
              <li
                key={row.id}
                className={`flex items-center justify-between gap-2 px-1 py-2 ${row.cheapest ? "rounded-lg bg-green-100 px-2" : ""}`}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{row.name}</span>
                  {row.cheapest ? <span className="text-xs font-semibold text-green-700">Cheapest</span> : null}
                </span>
                <span className={`shrink-0 tabular-nums ${row.cheapest ? "font-semibold text-green-700" : "text-sm"}`}>
                  {formatShopMoney(row.total)}
                </span>
              </li>
            ))}
          </ul>
          {cheapest ? (
            <p className="mt-2 text-sm">
              Shop <span className="font-semibold">{cheapest.name}</span> for about {formatShopMoney(cheapest.total)}.
            </p>
          ) : null}
        </section>
      ) : null}

      {!items.length ? (
        <p className="mt-6 text-sm text-muted">{canAdd ? "Move a dish to On the menu, or add extras here." : "When a house admin moves a dish to On the menu, those items show up here."}</p>
      ) : (
        aisles.map((aisle) => (
          <section key={aisle} className="mt-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-terracotta">{aisle}</h2>
            <p className="mt-0.5 text-[10px] text-muted">Prices in dollars</p>
            <ul className="mt-1 divide-y divide-rule rounded-xl border border-rule bg-card">
              <li className="grid grid-cols-[minmax(0,1fr)_repeat(5,2.15rem)] items-end gap-1 px-2 py-1 text-[9px] font-semibold uppercase leading-tight tracking-wide text-muted">
                <span>Item</span>
                {SHOP_STORES.map((store) => (
                  <span key={store.id} className={`text-right ${store.id === cheapest?.id ? "text-green-700" : ""}`}>
                    {STORE_SHORT[store.id]}
                  </span>
                ))}
              </li>
              {items
                .filter((item) => item.aisle === aisle)
                .map((item) => {
                  const prices = SHOP_STORES.map((store) => estimateLine(item, store.id, paid));
                  const low = Math.min(...prices);
                  return (
                  <li key={`${item.source}-${item.name}-${item.unit}`} className="grid grid-cols-[minmax(0,1fr)_repeat(5,2.15rem)] items-center gap-1 px-2 py-1.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => void send("PATCH", { name: item.name, checked: !item.checked }).catch((err) => setError(err instanceof Error ? err.message : "Could not update"))}
                      className="h-3.5 w-3.5 shrink-0"
                      aria-label={`Got ${item.name}`}
                    />
                    <div className="h-7 w-7 shrink-0 overflow-hidden rounded">
                      <RecipePhoto title={item.name} cuisine={AISLE_LOOK[item.aisle] || "other"} imageUrl={item.imageUrl} compact />
                    </div>
                    <p className={`min-w-0 flex-1 text-sm capitalize leading-tight ${item.checked ? "opacity-50 line-through" : ""}`}>
                      {item.name}
                      <span className="block text-xs font-normal normal-case text-muted">
                        {formatQty(item.quantity)} {item.unit}
                        {item.addedBy ? ` · ${item.addedBy}` : ""}
                      </span>
                    </p>
                    {item.source === "extra" && canAdd ? (
                      <button
                        type="button"
                        onClick={() => void send("DELETE", { name: item.name }).catch((err) => setError(err instanceof Error ? err.message : "Could not remove"))}
                        className="shrink-0 text-xs font-semibold text-pass"
                      >
                        ×
                      </button>
                    ) : null}
                    </span>
                    {prices.map((price, i) => (
                      <span
                        key={SHOP_STORES[i].id}
                        className={`text-right text-[11px] tabular-nums ${item.checked ? "opacity-50 line-through" : ""} ${price === low ? "rounded bg-green-100 font-semibold text-green-700" : "text-muted"}`}
                      >
                        {formatShopDollars(price)}
                      </span>
                    ))}
                  </li>
                  );
                })}
            </ul>
          </section>
        ))
      )}
      {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
    </main>
  );
}
