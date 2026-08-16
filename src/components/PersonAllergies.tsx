"use client";

import { FormEvent, useState } from "react";
import { COMMON_ALLERGIES } from "@/lib/allergy-names";

export function PersonAllergies({
  guestId,
  allergies,
  onPeople,
}: {
  guestId: number;
  allergies: string[];
  onPeople: (people: unknown) => void;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  async function save(next: string[]) {
    setError("");
    const res = await fetch("/api/cook/people", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: guestId, allergies: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save allergies");
      return;
    }
    onPeople(data.people || []);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const name = draft.trim();
    if (!name) return;
    void save([...allergies, name]);
    setDraft("");
  }

  return (
    <div className="mt-1 w-full">
      <div className="flex flex-wrap gap-1">
        {allergies.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => void save(allergies.filter((row) => row !== name))}
            className="rounded-full bg-pass/10 px-2 py-0.5 text-[11px] font-semibold text-pass"
          >
            {name} ×
          </button>
        ))}
        {COMMON_ALLERGIES.filter((name) => !allergies.includes(name)).slice(0, 4).map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => void save([...allergies, name])}
            className="rounded-full border border-rule px-2 py-0.5 text-[11px] font-semibold text-muted"
          >
            + {name}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="mt-1 flex gap-1">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Allergy"
          className="h-8 min-w-0 flex-1 rounded-lg border border-rule bg-cream px-2 text-xs"
        />
        <button type="submit" className="h-8 rounded-lg px-2 text-xs font-semibold text-olive">
          Add
        </button>
      </form>
      {error ? <p className="mt-1 text-xs text-pass">{error}</p> : null}
    </div>
  );
}
