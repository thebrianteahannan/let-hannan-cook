"use client";

import { useEffect, useState } from "react";

type Kitchen = {
  id: number;
  displayName: string;
  admin: boolean;
  kitchenOn: boolean;
  foodCount: number;
  spiceCount: number;
  gardenCount: number;
  cookedCount?: number;
};

type House = { meId: number; collective: boolean; kitchens: Kitchen[] };

function countLabel(kitchen: Kitchen, use: "pantry" | "cooked") {
  if (use === "cooked") return kitchen.cookedCount ? ` · ${kitchen.cookedCount}` : "";
  const n = kitchen.foodCount + kitchen.spiceCount + kitchen.gardenCount;
  return n ? ` · ${n}` : "";
}

export function HouseholdBar({ onChange, use = "pantry" }: { onChange?: () => void; use?: "pantry" | "cooked" }) {
  const [house, setHouse] = useState<House | null>(null);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/household");
    if (!res.ok) return;
    setHouse(await res.json());
  }

  useEffect(() => {
    void load();
  }, []);

  async function patch(body: object) {
    setError("");
    const res = await fetch("/api/household", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update kitchens");
      return;
    }
    setHouse(data);
    onChange?.();
  }

  if (!house?.kitchens.length) return null;

  return (
    <section className="mt-4 rounded-xl border border-rule bg-card p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-olive">Kitchens</p>
          <p className="mt-1 text-sm text-muted">
            {use === "cooked"
              ? house.collective
                ? "You see cooked dishes from everyone who's here, including you. Turn this off at your own house."
                : "Only your cooked dishes. Join the collective when you're at this house to see both."
              : house.collective
                ? "You're in this house's collective. Recipes use your pantry and everyone else who's here. Turn this off at your own house."
                : "Only your pantry. Join the collective when you're at this house to cook with both."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void patch({ collective: !house.collective })}
          className={`h-9 shrink-0 rounded-lg px-3 text-xs font-semibold ${house.collective ? "bg-olive text-white" : "border border-rule"}`}
        >
          {house.collective ? "In the collective" : "Just my pantry"}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {house.kitchens.map((kitchen) => {
          const mine = kitchen.id === house.meId;
          const here = kitchen.kitchenOn;
          const label = `${mine ? "You" : kitchen.displayName}${countLabel(kitchen, use)}${here ? "" : " · at their house"}`;
          const className = `rounded-full px-3 py-1 text-sm font-semibold ${
            here ? "bg-olive text-white" : "border border-rule text-muted"
          }`;
          if (!mine) {
            return (
              <span key={kitchen.id} className={className}>
                {label}
              </span>
            );
          }
          return (
            <button key={kitchen.id} type="button" onClick={() => void patch({ kitchenOn: !here, kitchenId: kitchen.id })} className={className}>
              {label}
            </button>
          );
        })}
      </div>
      {error ? <p className="mt-2 text-xs text-pass">{error}</p> : null}
    </section>
  );
}
