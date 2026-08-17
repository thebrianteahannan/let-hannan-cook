"use client";

import { FormEvent, useEffect, useState } from "react";
import { formatShopMoney } from "@/lib/shop-prices";

export function AdminBudget() {
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/cook/budget");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load budget");
    const next = typeof data.budget === "number" ? data.budget : 0;
    setSaved(next);
    setDraft(next ? String(next) : "");
  }

  useEffect(() => {
    void load().catch((err) => setError(err instanceof Error ? err.message : "Could not load budget"));
  }, []);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/cook/budget", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ budget: draft.trim() ? Number(draft) : 0 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      const next = typeof data.budget === "number" ? data.budget : 0;
      setSaved(next);
      setDraft(next ? String(next) : "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-rule bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">Weekly budget</p>
      <p className="mt-1 text-sm text-muted">
        Cap for missing ingredients on dishes with a cook night — today plus the next 7 days. Menu says if the week is over or under. Leave blank or 0 to hide the bar.
      </p>
      <form onSubmit={(e) => void onSave(e)} className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">$</span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/[^0-9.]/g, "").slice(0, 7))}
          inputMode="decimal"
          placeholder="150"
          className="h-11 w-28 rounded-xl border border-rule bg-cream px-3 text-sm"
        />
        <button type="submit" disabled={busy} className="h-11 rounded-xl bg-olive px-3 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? "Saving…" : "Save"}
        </button>
      </form>
      <p className="mt-2 text-sm text-muted">{saved ? `On Menu: ${formatShopMoney(saved)} this week.` : "No weekly cap right now."}</p>
      {error ? <p className="mt-2 text-sm text-pass">{error}</p> : null}
    </section>
  );
}
