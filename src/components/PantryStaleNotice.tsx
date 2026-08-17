"use client";

import Link from "next/link";
import { foodSnapshotAgeDays, foodSnapshotNeedsUpdate } from "@/lib/pantry-fresh";

export function PantryStaleNotice({
  createdAt,
  href = "/pantry?add=fridge",
  onUpdate,
}: {
  createdAt: string | null;
  href?: string;
  onUpdate?: () => void;
}) {
  const need = foodSnapshotNeedsUpdate(createdAt);
  if (!need) return null;
  const days = foodSnapshotAgeDays(createdAt);
  const when = days == null ? "" : days === 0 ? "earlier today" : days === 1 ? "1 day ago" : `${days} days ago`;

  return (
    <section className="mt-4 rounded-xl border border-terracotta/40 bg-terracotta/10 p-3">
      <p className="text-sm font-semibold text-terracotta">
        {need === "missing" ? "Add a fridge snapshot" : "Fridge is out of date"}
      </p>
      <p className="mt-1 text-sm text-muted">
        {need === "missing"
          ? "Fridge items change quickly. Save a new fridge snapshot so recipes use what’s actually in there. Dry pantry and spices can wait."
          : `Last fridge snapshot was ${when}. Fridge items go bad quickly — add a new fridge photo. Dry pantry and spices don’t need that timer.`}
      </p>
      {onUpdate ? (
        <button type="button" onClick={onUpdate} className="mt-3 h-10 w-full rounded-xl bg-terracotta text-sm font-semibold text-white">
          Photograph the fridge
        </button>
      ) : (
        <Link href={href} className="mt-3 flex h-10 items-center justify-center rounded-xl bg-terracotta text-sm font-semibold text-white">
          Photograph the fridge
        </Link>
      )}
    </section>
  );
}
