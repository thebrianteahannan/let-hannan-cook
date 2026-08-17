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

export function useTogether() {
  const [together, setTogether] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/household")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (alive && data) setTogether(Boolean(data.collective));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return [together, setTogether] as const;
}

function countLabel(kitchen: Kitchen, use: "pantry" | "cooked" | "ideas" | "menu" | "recipes") {
  if (use === "cooked") return kitchen.cookedCount ? ` · ${kitchen.cookedCount}` : "";
  if (use === "menu") return "";
  const n = kitchen.foodCount + kitchen.spiceCount + kitchen.gardenCount;
  return n ? ` · ${n}` : "";
}

export function HouseholdBar({
  onChange,
  onScope,
  onRevert,
  use = "pantry",
  refresh = "",
}: {
  onChange?: () => void;
  onScope?: (collective: boolean) => void;
  onRevert?: (collective: boolean) => void;
  use?: "pantry" | "cooked" | "ideas" | "menu" | "recipes";
  refresh?: string;
}) {
  const [house, setHouse] = useState<House | null>(null);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/household");
    if (!res.ok) return;
    setHouse(await res.json());
  }

  useEffect(() => {
    void load();
  }, [refresh]);

  async function patch(body: { collective?: boolean; kitchenOn?: boolean; kitchenId?: number }) {
    if (!house) return;
    setError("");
    const prev = house;
    const nextOn = typeof body.collective === "boolean" ? body.collective : typeof body.kitchenOn === "boolean" ? body.kitchenOn : prev.collective;
    setHouse({
      ...prev,
      collective: nextOn,
      kitchens: prev.kitchens.map((kitchen) => (kitchen.id === prev.meId ? { ...kitchen, kitchenOn: nextOn } : kitchen)),
    });
    onScope?.(nextOn);
    try {
      const res = await fetch("/api/household", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setHouse(prev);
        onRevert?.(prev.collective);
        setError(data.error || "Could not update family");
        return;
      }
      if (data.kitchens) setHouse(data);
      onChange?.();
    } catch {
      setHouse(prev);
      onRevert?.(prev.collective);
      setError("Could not update family");
    }
  }

  if (!house?.kitchens.length) return null;

  return (
    <section className="mt-4 rounded-xl border border-rule bg-card p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">Family</p>
      <p className="mt-1 text-sm text-muted">
            {use === "ideas"
              ? house.collective
                ? "Your recipes, plus dishes you can only make by pairing food. Not the other kitchen's list. Pick Just mine at your own house."
                : "Only your food. Pick Together to add dishes pairing unlocks — not everyone else's recipes."
              : use === "cooked"
              ? house.collective
                ? "You see dishes the family has made, including yours. Pick Just mine at your own house."
                : "Only your cooked dishes. Pick Together when you're at this house to see the family's too."
              : use === "menu"
              ? house.collective
                ? "You see dishes the family put on the Menu, including yours. Pick Just mine at your own house."
                : "Only dishes you added to the Menu. Pick Together when you're at this house to see the family's too."
              : use === "recipes"
              ? house.collective
                ? "Ready uses food from everyone who's here. Ready and close dishes show in one list. Pick Just mine at your own house."
                : "Ready uses only your food. Pick Together to use food from everyone who's here — ready and close show together."
              : house.collective
                ? "Cooking with everyone who's here. Pick Just mine at your own house."
                : "Only your food. Pick Together when you're at this house to cook with the family."}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-rule bg-cream p-1">
        <button
          type="button"
          aria-pressed={!house.collective}
          onClick={() => {
            if (house.collective) void patch({ collective: false });
          }}
          className={`h-9 rounded-lg text-xs font-semibold ${!house.collective ? "bg-olive text-white" : "text-muted"}`}
        >
          Just mine
        </button>
        <button
          type="button"
          aria-pressed={house.collective}
          onClick={() => {
            if (!house.collective) void patch({ collective: true });
          }}
          className={`h-9 rounded-lg text-xs font-semibold ${house.collective ? "bg-olive text-white" : "text-muted"}`}
        >
          Together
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
