"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageLoading } from "@/components/PageLoading";

type Person = { id: number; displayName: string; locked: boolean; admin: boolean; hasPin: boolean };

export default function JoinPage() {
  const router = useRouter();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [guestId, setGuestId] = useState(0);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.guest) {
          router.replace("/cooking");
          return null;
        }
        return fetch("/api/join").then((r) => r.json());
      })
      .then((data) => {
        if (!data) return;
        setPeople(data.people || []);
      })
      .catch(() => setPeople([]));
  }, [router]);

  const picked = people?.find((p) => p.id === guestId);
  const housePin = guestId === -1 || Boolean(picked && picked.admin && !picked.hasPin);
  const hasAdmin = Boolean(people?.some((p) => p.admin));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (housePin) {
      const res = await fetch("/api/cook/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Wrong admin code");
        return;
      }
      router.push("/cooking");
      return;
    }
    if (!guestId) {
      setError("Pick your name");
      return;
    }
    if (picked?.locked) {
      setError("Locked. Ask the admin to unlock you.");
      return;
    }
    const res = await fetch("/api/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestId, pin }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not join");
      if (data.error?.includes("Locked") && people) {
        setPeople(people.map((p) => (p.id === guestId ? { ...p, locked: true } : p)));
      }
      return;
    }
    router.push("/cooking");
  }

  if (!people) return <PageLoading page="join" full />;

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">Swipe · Tally · Cook</p>
      <h1 className="mt-3 font-serif text-5xl leading-tight">Let Hannan Cook</h1>
      <p className="mt-3 text-lg text-muted">
        {housePin ? "Enter the house admin code." : people.length ? "Pick your name and enter your one-digit code." : "Ask Brian to add you."}
      </p>
      <form onSubmit={onSubmit} className="mt-8">
        <div className="flex flex-wrap gap-2">
          {!hasAdmin ? (
            <button
              type="button"
              onClick={() => {
                setGuestId(-1);
                setPin("");
                setError("");
              }}
              className={`h-11 rounded-xl px-3 text-sm font-semibold ${
                guestId === -1 ? "bg-olive text-white" : "border border-rule bg-card"
              }`}
            >
              Admin
            </button>
          ) : null}
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => {
                setGuestId(person.id);
                setPin("");
                setError("");
              }}
              className={`h-11 rounded-xl px-3 text-sm font-semibold ${
                guestId === person.id ? "bg-terracotta text-white" : "border border-rule bg-card"
              } ${person.locked ? "opacity-60" : ""}`}
            >
              {person.displayName}
              {person.locked ? " · locked" : ""}
            </button>
          ))}
        </div>
        {guestId ? (
          <>
            <label className="mt-5 block text-sm font-semibold" htmlFor="pin">
              {housePin ? "Admin code" : "Your code"}
            </label>
            <input
              id="pin"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, housePin ? 2 : 1))}
              inputMode="numeric"
              autoComplete="off"
              maxLength={housePin ? 2 : 1}
              className="mt-2 h-14 w-full rounded-xl border border-rule bg-card px-4 text-center text-2xl tracking-widest"
              placeholder="•"
            />
            {error ? <p className="mt-2 text-sm text-pass">{error}</p> : null}
            <button type="submit" className="mt-5 h-14 w-full rounded-xl bg-terracotta font-semibold text-white">
              Start Cookin&apos;
            </button>
          </>
        ) : null}
      </form>
    </main>
  );
}
