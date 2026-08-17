"use client";

import { useRef } from "react";
import { HouseholdBar } from "@/components/HouseholdBar";
import { loadPantryHome, mineOnlyPantry, type PantryHome } from "@/lib/pantry-cache";

export function PantryFamilyWait() {
  return (
    <section className="mt-5 rounded-xl border border-rule bg-card px-5 py-8" aria-live="polite">
      <p className="font-serif text-2xl">Loading the family's food…</p>
      <p className="mt-2 text-sm text-muted">Fridge, pantry, spices, and garden from everyone who's here.</p>
    </section>
  );
}

export function PantryFamilyBar({
  refresh,
  home,
  onHome,
  onUnauthorized,
  onTogether,
}: {
  refresh: string;
  home: PantryHome;
  onHome: (next: PantryHome, busy: boolean) => void;
  onUnauthorized: () => void;
  onTogether?: (collective: boolean) => void;
}) {
  const stash = useRef<PantryHome | null>(null);

  return (
    <HouseholdBar
      refresh={refresh}
      onScope={(collective) => {
        onTogether?.(collective);
        if (!stash.current) stash.current = home;
        if (!collective && home.guestId) onHome(mineOnlyPantry(home, home.guestId), false);
        else onHome(home, true);
      }}
      onRevert={(collective) => {
        onTogether?.(collective);
        if (stash.current) onHome(stash.current, false);
        stash.current = null;
      }}
      onChange={() => {
        void loadPantryHome(true).then((result) => {
          if (result === "unauthorized") {
            onUnauthorized();
            return;
          }
          if (result) onHome(result, false);
          else if (stash.current) onHome(stash.current, false);
          else onHome(home, false);
          stash.current = null;
        });
      }}
    />
  );
}
