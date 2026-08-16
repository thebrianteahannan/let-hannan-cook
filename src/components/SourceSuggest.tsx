"use client";

import { FormEvent, useState } from "react";

export function SourceSuggest({
  onImported,
  compact,
  actionLabel = "Suggest",
}: {
  onImported?: (feedName: string, added: number) => void;
  compact?: boolean;
  actionLabel?: string;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNote("");
    try {
      const res = await fetch("/api/feeds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add that source");
      setName("");
      setNote(data.note || `Saved ${data.feedName}.`);
      onImported?.(data.feedName, data.added || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that source");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {compact ? null : (
        <p className="mb-2 text-sm text-muted">
          Name a cook, or paste a YouTube channel or Instagram page. We save it and search public recipe catalogs — we
          don&apos;t copy recipes off those sites.
        </p>
      )}
      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="A cook, YouTube channel, or Instagram page"
          autoComplete="off"
          className="h-10 min-w-0 flex-1 rounded-xl border border-rule bg-card px-3 text-sm"
        />
        <button
          type="submit"
          disabled={busy || name.trim().length < 2}
          className="h-10 shrink-0 rounded-xl bg-terracotta px-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Fetching…" : actionLabel}
        </button>
      </form>
      {note ? <p className="mt-1 text-xs text-olive">{note}</p> : null}
      {error ? <p className="mt-1 text-xs text-pass">{error}</p> : null}
      {compact ? (
        <p className="mt-1 text-[11px] text-muted">We search public catalogs. We don&apos;t copy recipes off YouTube or Instagram.</p>
      ) : null}
    </div>
  );
}
