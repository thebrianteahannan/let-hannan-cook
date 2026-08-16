"use client";

import { FormEvent, useEffect, useState } from "react";
import type { HomeSupply } from "@/lib/home-supply-due";

export function AdminHome() {
  const [items, setItems] = useState<HomeSupply[]>([]);
  const [name, setName] = useState("");
  const [months, setMonths] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/cook/home");
    if (!res.ok) return;
    const data = await res.json();
    setItems(data.items || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function send(method: string, body: object) {
    setError("");
    const res = await fetch("/api/cook/home", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not update");
    setItems(data.items || []);
  }

  function onAdd(e: FormEvent) {
    e.preventDefault();
    const everyMonths = Number(months);
    void send("POST", {
      name,
      ...(everyMonths > 0 ? { everyMonths } : {}),
    })
      .then(() => {
        setName("");
        setMonths("");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not add"));
  }

  return (
    <section className="rounded-2xl border border-rule bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">House supplies</p>
      <p className="mt-1 text-sm text-muted">
        Filters, paper goods, and other restocks. Mark Need when you are low. For filters, set last changed so we know when it is due.
      </p>
      <form onSubmit={onAdd} className="mt-3 flex flex-wrap gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Paper towels, light bulbs…"
          className="h-11 min-w-0 flex-1 rounded-xl border border-rule bg-cream px-3 text-sm"
        />
        <input
          value={months}
          onChange={(e) => setMonths(e.target.value.replace(/\D/g, "").slice(0, 2))}
          inputMode="numeric"
          placeholder="Months"
          title="Replace every N months, for filters"
          className="h-11 w-20 rounded-xl border border-rule bg-cream px-2 text-center text-sm"
        />
        <button type="submit" className="h-11 rounded-xl bg-olive px-3 text-sm font-semibold text-white">
          Add
        </button>
      </form>
      <ul className="mt-3 divide-y divide-rule">
        {items.map((row) => {
          const attention = row.needed || row.due;
          return (
            <li key={row.id} className="py-3">
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void send("PATCH", attention ? { id: row.id, gotIt: true } : { id: row.id, needed: true }).catch((err) =>
                      setError(err instanceof Error ? err.message : "Could not update"),
                    )
                  }
                  className={`mt-0.5 h-8 shrink-0 rounded-lg px-2 text-xs font-semibold ${attention ? "bg-olive text-white" : "border border-rule text-muted"}`}
                >
                  {attention ? "Got it" : "Need"}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{row.name}</p>
                  {row.dueLabel ? <p className={`text-xs ${row.due ? "text-pass" : "text-muted"}`}>{row.dueLabel}</p> : null}
                  <input
                    defaultValue={row.note}
                    key={`${row.id}-${row.note}`}
                    onBlur={(e) => {
                      if (e.target.value === row.note) return;
                      void send("PATCH", { id: row.id, note: e.target.value }).catch((err) =>
                        setError(err instanceof Error ? err.message : "Could not save note"),
                      );
                    }}
                    placeholder="Size, brand…"
                    className="mt-1 h-8 w-full rounded-lg border border-rule bg-cream px-2 text-xs"
                  />
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <label className="flex items-center gap-1">
                      Every
                      <input
                        defaultValue={row.everyMonths || ""}
                        key={`${row.id}-m-${row.everyMonths || 0}`}
                        onBlur={(e) => {
                          const next = e.target.value ? Number(e.target.value) : null;
                          if (next === row.everyMonths || (!next && !row.everyMonths)) return;
                          void send("PATCH", { id: row.id, everyMonths: next || 0 }).catch((err) =>
                            setError(err instanceof Error ? err.message : "Could not save"),
                          );
                        }}
                        inputMode="numeric"
                        className="h-7 w-10 rounded-md border border-rule bg-cream text-center"
                      />
                      months
                    </label>
                    {row.everyMonths ? (
                      <label className="flex items-center gap-1">
                        Last
                        <input
                          type="date"
                          value={row.lastChanged || ""}
                          onChange={(e) =>
                            void send("PATCH", { id: row.id, lastChanged: e.target.value || null }).catch((err) =>
                              setError(err instanceof Error ? err.message : "Could not save"),
                            )
                          }
                          className="h-7 rounded-md border border-rule bg-cream px-1"
                        />
                      </label>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void send("DELETE", { id: row.id }).catch((err) => setError(err instanceof Error ? err.message : "Could not remove"))}
                  className="text-sm font-semibold text-pass"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {error ? <p className="mt-3 text-sm text-pass">{error}</p> : null}
    </section>
  );
}
