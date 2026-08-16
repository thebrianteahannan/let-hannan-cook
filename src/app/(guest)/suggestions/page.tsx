"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SUGGEST_KINDS, suggestKindLabel, type SuggestKind } from "@/lib/house-suggest";

type Row = {
  id: number;
  guestId: number;
  by: string;
  kind: SuggestKind;
  name: string;
  url: string;
  imageUrl: string | null;
};

export default function SuggestionsPage() {
  const router = useRouter();
  const [kind, setKind] = useState<SuggestKind>("cook");
  const [name, setName] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [meId, setMeId] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const hint = SUGGEST_KINDS.find((row) => row.id === kind)?.hint || "";

  async function load() {
    const res = await fetch("/api/suggestions");
    if (res.status === 401) {
      router.replace("/");
      return;
    }
    if (!res.ok) return;
    const data = await res.json();
    setRows(data.suggestions || []);
    setMeId(data.meId || 0);
  }

  useEffect(() => {
    void load();
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    setBusy(true);
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, name }),
      });
      const data = await res.json();
      if (res.status === 401) {
        router.replace("/");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Could not suggest");
      setRows(data.suggestions || []);
      setName("");
      setOk("Suggested. An admin will decide whether to add it.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not suggest");
    } finally {
      setBusy(false);
    }
  }

  async function skip(id: number) {
    setError("");
    const res = await fetch(`/api/suggestions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "skip" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not remove");
      return;
    }
    setRows(data.suggestions || []);
  }

  return (
    <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
      <h1 className="font-serif text-4xl">Suggestions</h1>
      <p className="mt-1 text-muted">
        Ask the house to add a YouTube channel, a cook, an Instagram page, or one recipe. We do not copy recipes off
        YouTube or Instagram. An admin reviews the list and chooses what to put in.
      </p>

      <div className="mt-5 grid grid-cols-4 gap-1 rounded-xl border border-rule bg-card p-1">
        {SUGGEST_KINDS.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => setKind(row.id)}
            className={`min-h-10 rounded-lg px-1 text-xs font-semibold ${kind === row.id ? "bg-olive text-white" : "text-muted"}`}
          >
            {row.name}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="mt-3 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={hint}
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-xl border border-rule bg-card px-3 text-sm"
        />
        <button type="submit" disabled={busy || name.trim().length < 2} className="h-11 rounded-xl bg-olive px-3 text-sm font-semibold text-white disabled:opacity-60">
          Suggest
        </button>
      </form>
      {ok ? <p className="mt-2 text-sm text-olive">{ok}</p> : null}
      {error ? <p className="mt-2 text-sm text-pass">{error}</p> : null}

      <h2 className="mt-8 font-serif text-2xl">Waiting on an admin</h2>
      {rows === null ? (
        <p className="mt-3 text-sm text-muted">Loading suggestions…</p>
      ) : !rows.length ? (
        <p className="mt-3 text-sm text-muted">Nothing waiting. Suggest a cook, channel, or recipe above.</p>
      ) : (
        <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule bg-card">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-2 p-3">
              {row.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block font-serif text-lg leading-tight">{row.name}</span>
                <span className="block text-xs text-muted">
                  {suggestKindLabel(row.kind)} · {row.by}
                </span>
              </span>
              {row.guestId === meId ? (
                <button type="button" onClick={() => void skip(row.id)} className="shrink-0 text-xs font-semibold text-pass">
                  Remove
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
