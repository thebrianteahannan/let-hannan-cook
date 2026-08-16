"use client";

import { FormEvent, useState } from "react";
import { EAT_STYLES } from "@/lib/eat-style";

export function PersonEatStyle({
  guestId,
  eatStyle,
  eatNote,
  onPeople,
}: {
  guestId: number;
  eatStyle: string;
  eatNote: string;
  onPeople: (people: unknown) => void;
}) {
  const [note, setNote] = useState(eatNote);
  const [error, setError] = useState("");

  async function save(next: { eatStyle?: string; eatNote?: string }) {
    setError("");
    const res = await fetch("/api/cook/people", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: guestId, ...next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save how they eat");
      return;
    }
    onPeople(data.people || []);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void save({ eatNote: note });
  }

  return (
    <div className="mt-2 w-full">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">How they like to eat</p>
      <div className="mt-1 flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => void save({ eatStyle: "" })}
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${eatStyle ? "border border-rule text-muted" : "bg-olive text-white"}`}
        >
          No tag
        </button>
        {EAT_STYLES.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => void save({ eatStyle: row.id })}
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              eatStyle === row.id ? "bg-olive text-white" : "border border-rule text-muted"
            }`}
          >
            {row.name}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="mt-1 flex gap-1">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional — keep it lean, flavor first…"
          maxLength={80}
          className="h-8 min-w-0 flex-1 rounded-lg border border-rule bg-cream px-2 text-xs"
        />
        <button type="submit" className="h-8 rounded-lg px-2 text-xs font-semibold text-olive">
          Save
        </button>
      </form>
      {error ? <p className="mt-1 text-xs text-pass">{error}</p> : null}
    </div>
  );
}
