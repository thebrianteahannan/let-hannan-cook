"use client";

import { useEffect, useState } from "react";
import { suggestKindLabel, type SuggestKind } from "@/lib/house-suggest";

type Row = {
  id: number;
  by: string;
  kind: SuggestKind;
  name: string;
  url: string;
  imageUrl: string | null;
};

export function AdminSuggestions() {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function load() {
    const res = await fetch("/api/suggestions");
    if (!res.ok) return;
    const data = await res.json();
    setRows(data.suggestions || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function act(id: number, action: "add" | "skip") {
    setError("");
    setNote("");
    setBusy(id);
    try {
      const res = await fetch(`/api/suggestions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update");
      setRows(data.suggestions || []);
      if (data.note) setNote(data.note);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update");
    } finally {
      setBusy(0);
    }
  }

  return (
    <section className="rounded-2xl border border-rule bg-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-olive">Suggestions</p>
      <p className="mt-1 text-sm text-muted">
        From the Suggestions page and recipe pings. Add pulls a public catalog match — we do not copy YouTube or
        Instagram. Skip leaves it out.
      </p>
      {!rows.length ? (
        <p className="mt-3 text-sm text-muted">No open suggestions.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((row) => (
            <li key={row.id} className="rounded-xl border border-rule p-2">
              {row.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.imageUrl} alt="" className="mb-2 max-h-56 w-full rounded-lg object-contain" />
              ) : null}
              <p className="font-serif text-lg leading-tight">{row.name}</p>
              <p className="text-xs text-muted">
                {suggestKindLabel(row.kind)} · {row.by}
                {row.url ? ` · ${row.url}` : ""}
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  disabled={busy === row.id}
                  onClick={() => void act(row.id, "add")}
                  className="h-9 rounded-lg bg-olive px-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {busy === row.id ? "Adding…" : "Add"}
                </button>
                <button
                  type="button"
                  disabled={busy === row.id}
                  onClick={() => void act(row.id, "skip")}
                  className="h-9 rounded-lg border border-rule px-3 text-sm font-semibold disabled:opacity-60"
                >
                  Skip
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {note ? <p className="mt-3 text-sm text-olive">{note}</p> : null}
      {error ? <p className="mt-3 text-sm text-pass">{error}</p> : null}
    </section>
  );
}
