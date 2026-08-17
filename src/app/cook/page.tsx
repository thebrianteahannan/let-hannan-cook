"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { AdminBudget } from "@/components/AdminBudget";
import { AdminCopyright } from "@/components/AdminCopyright";
import { AdminGuide } from "@/components/AdminGuide";
import { AdminHome } from "@/components/AdminHome";
import { AdminMealCheck } from "@/components/AdminMealCheck";
import { AdminPhotos } from "@/components/AdminPhotos";
import { AdminPrices } from "@/components/AdminPrices";
import { AdminReceipts } from "@/components/AdminReceipts";
import { AdminSuggestions } from "@/components/AdminSuggestions";
import { HouseNav } from "@/components/HouseNav";
import { PersonAllergies } from "@/components/PersonAllergies";
import { PersonEatStyle } from "@/components/PersonEatStyle";
import { PersonTaste } from "@/components/PersonTaste";
import type { TasteProfile } from "@/lib/taste-profile";
import { RecipeSourcesAdmin } from "@/components/RecipeSourcesAdmin";

type Person = {
  id: number;
  displayName: string;
  pin: string;
  locked: boolean;
  admin?: boolean;
  loggedIn?: boolean;
  allergies?: string[];
  eatStyle?: string;
  eatNote?: string;
  taste?: TasteProfile;
};

export default function CookPage() {
  const [isHost, setIsHost] = useState(false);
  const [pin, setPin] = useState("");
  const [pinLen, setPinLen] = useState(2);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const pinRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [tailscaleUrl, setTailscaleUrl] = useState("");
  const [tailscaleQr, setTailscaleQr] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [editCode, setEditCode] = useState<Record<number, string>>({});
  const [tab, setTab] = useState<"guide" | "people" | "home" | "receipts" | "prices" | "budget" | "meal" | "photos" | "sources" | "copyright" | "suggestions">("people");
  const [meId, setMeId] = useState<number | null>(null);

  async function refreshHost() {
    const me = await fetch("/api/me").then((r) => r.json());
    setMeId(me.guest?.id ?? null);
    if (!me.isHost) {
      setIsHost(false);
      return;
    }
    const [house, roster] = await Promise.all([fetch("/api/house").then((r) => r.json()), fetch("/api/cook/people").then((r) => r.json())]);
    setUrl(house.url || "");
    setQr(house.qr || "");
    setTailscaleUrl(house.tailscaleUrl || "");
    setTailscaleQr(house.tailscaleQr || "");
    setPeople(roster.people || []);
    setIsHost(true);
  }

  useEffect(() => {
    let alive = true;
    void fetch("/api/join")
      .then((r) => r.json())
      .then((data) => {
        const n = Number(data.adminPinLength);
        if (alive && Number.isInteger(n) && n > 0) setPinLen(n);
      })
      .catch(() => {});
    void fetch("/api/cook/pin", { method: "DELETE", keepalive: true }).then(() =>
      fetch("/api/me")
        .then((r) => r.json())
        .then((me) => {
          if (alive) setMeId(me.guest?.id ?? null);
        }),
    );
    return () => {
      alive = false;
      void fetch("/api/cook/pin", { method: "DELETE", keepalive: true });
    };
  }, []);

  useEffect(() => {
    if (!isHost || tab !== "people") return;
    const t = window.setInterval(() => {
      void fetch("/api/cook/people")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.people) setPeople(data.people);
        });
    }, 15000);
    return () => window.clearInterval(t);
  }, [isHost, tab]);

  useEffect(() => {
    if (isHost) return;
    const t = window.setTimeout(() => pinRef.current?.focus(), 50);
    return () => window.clearTimeout(t);
  }, [isHost]);

  async function unlock(code: string) {
    if (submitting.current || code.length !== pinLen) return;
    submitting.current = true;
    setError("");
    try {
      const res = await fetch("/api/cook/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Wrong PIN");
        setPin("");
        pinRef.current?.focus();
        return;
      }
      setPin("");
      await refreshHost();
    } finally {
      submitting.current = false;
    }
  }

  function onPin(e: FormEvent) {
    e.preventDefault();
    void unlock(pin);
  }

  function onPinChange(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, pinLen);
    setPin(next);
    if (next.length === pinLen) void unlock(next);
  }

  return (
    <div className="house-nav-pad min-h-[100dvh]">
      <main className="mx-auto max-w-lg px-4 pb-10 pt-6">
        <h1 className="font-serif text-4xl">Admin</h1>
        <p className="mt-1 text-muted">Guide, people, home supplies, receipts, prices, meal check, suggestions, recipe sources, copyright review, house admins, QR, and photos.</p>

        {!isHost ? (
          <form onSubmit={onPin} className="mt-6">
            <label className="text-sm font-semibold" htmlFor="pin">
              Admin PIN — required each time you open Admin. It unlocks when the last digit is in.
            </label>
            <input
              id="pin"
              ref={pinRef}
              type="text"
              value={pin}
              onChange={(e) => onPinChange(e.target.value)}
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              maxLength={pinLen}
              className={`mt-2 h-14 w-full rounded-xl border border-rule bg-card px-4 text-center text-2xl tracking-widest ${pinLen > 1 ? "[-webkit-text-security:disc]" : ""}`}
              placeholder={"•".repeat(pinLen)}
            />
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => setTab("guide")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "guide" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Guide
              </button>
              <button
                type="button"
                onClick={() => setTab("people")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "people" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                People
              </button>
              <button
                type="button"
                onClick={() => setTab("home")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "home" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => setTab("receipts")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "receipts" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Receipts
              </button>
              <button
                type="button"
                onClick={() => setTab("prices")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "prices" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Prices
              </button>
              <button
                type="button"
                onClick={() => setTab("budget")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "budget" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Budget
              </button>
              <button
                type="button"
                onClick={() => setTab("meal")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "meal" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Meal
              </button>
              <button
                type="button"
                onClick={() => setTab("photos")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "photos" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Missing Photos
              </button>
              <button
                type="button"
                onClick={() => setTab("suggestions")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "suggestions" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Suggestions
              </button>
              <button
                type="button"
                onClick={() => setTab("sources")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "sources" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Sources
              </button>
              <button
                type="button"
                onClick={() => setTab("copyright")}
                className={`h-10 rounded-lg text-xs font-semibold ${tab === "copyright" ? "bg-olive text-white" : "bg-card text-muted"}`}
              >
                Copyright
              </button>
            </div>
            {tab === "guide" ? (
              <AdminGuide />
            ) : tab === "home" ? (
              <AdminHome />
            ) : tab === "meal" ? (
              <AdminMealCheck people={people} meId={meId} />
            ) : tab === "photos" ? (
              <AdminPhotos />
            ) : tab === "receipts" ? (
              <AdminReceipts />
            ) : tab === "prices" ? (
              <AdminPrices />
            ) : tab === "budget" ? (
              <AdminBudget />
            ) : tab === "suggestions" ? (
              <AdminSuggestions />
            ) : tab === "sources" ? (
              <RecipeSourcesAdmin embedded />
            ) : tab === "copyright" ? (
              <AdminCopyright />
            ) : (
            <>
            <section className="rounded-2xl border border-rule bg-card p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-olive">Share this on the Wi-Fi</p>
              <p className="mt-2 break-all font-semibold">{url}</p>
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="House QR code" className="mx-auto mt-3 h-48 w-48" />
              ) : null}
              <p className="mt-2 text-sm text-muted">Phones on this Wi-Fi use this address.</p>
            </section>
            {tailscaleUrl ? (
              <section className="rounded-2xl border border-rule bg-card p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wide text-olive">Away on Tailscale</p>
                <p className="mt-2 break-all font-semibold">{tailscaleUrl}</p>
                {tailscaleQr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={tailscaleQr} alt="Tailscale QR code" className="mx-auto mt-3 h-48 w-48" />
                ) : null}
                <p className="mt-2 text-sm text-muted">Phones on the tailnet use this when you are not on the house Wi-Fi.</p>
              </section>
            ) : null}
            <section className="rounded-2xl border border-rule bg-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-olive">Who can log in</p>
              <p className="mt-1 text-sm text-muted">Give each person a one-digit code. Mark house admins so they can manage this the same way you do.</p>
              {people.some((p) => p.loggedIn) ? (
                <p className="mt-2 text-sm text-olive">
                  Logged in now: {people.filter((p) => p.loggedIn).map((p) => (p.id === meId ? `${p.displayName} (this phone)` : p.displayName)).join(", ")}
                </p>
              ) : (
                <p className="mt-2 text-sm text-muted">Nobody is signed in right now.</p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void (async () => {
                    setError("");
                    const res = await fetch("/api/cook/people", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ name: newName, pin: newCode }),
                    });
                    const data = await res.json();
                    if (!res.ok) {
                      setError(data.error || "Could not add");
                      return;
                    }
                    setPeople(data.people || []);
                    setNewName("");
                    setNewCode("");
                  })();
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="First name"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-rule bg-cream px-3 text-sm"
                />
                <input
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.replace(/\D/g, "").slice(0, 1))}
                  inputMode="numeric"
                  maxLength={1}
                  placeholder="#"
                  className="h-11 w-12 rounded-xl border border-rule bg-cream text-center text-lg"
                />
                <button type="submit" className="h-11 rounded-xl bg-olive px-3 text-sm font-semibold text-white">
                  Add
                </button>
              </form>
              <ul className="mt-3 divide-y divide-rule">
                {people.map((person) => (
                  <li key={person.id} className="py-2">
                    <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {person.displayName}
                        {person.loggedIn ? <span className="ml-2 text-xs font-semibold text-olive">{person.id === meId ? "Logged in · this phone" : "Logged in"}</span> : null}
                      </span>
                      <span className="text-xs text-muted">
                        {person.admin ? "House admin" : "Guest"}
                        {person.pin ? ` · code ${person.pin}` : " · no code yet"}
                        {person.locked ? " · locked" : ""}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void fetch("/api/cook/people", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: person.id, admin: !person.admin }),
                        })
                          .then((res) => res.json().then((data) => ({ res, data })))
                          .then(({ res, data }) => {
                            if (!res.ok) {
                              setError(data.error || "Could not update admin");
                              return;
                            }
                            setPeople(data.people || []);
                          });
                      }}
                      className={`text-xs font-semibold ${person.admin ? "text-olive" : "text-muted"}`}
                    >
                      {person.admin ? "Admin ✓" : "Make admin"}
                    </button>
                    <input
                      value={editCode[person.id] ?? ""}
                      onChange={(e) => setEditCode({ ...editCode, [person.id]: e.target.value.replace(/\D/g, "").slice(0, 1) })}
                      inputMode="numeric"
                      maxLength={1}
                      placeholder="#"
                      className="h-9 w-10 rounded-lg border border-rule bg-cream text-center"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = editCode[person.id];
                        if (!next) return;
                        void fetch("/api/cook/people", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: person.id, pin: next }),
                        })
                          .then((res) => res.json().then((data) => ({ res, data })))
                          .then(({ res, data }) => {
                            if (!res.ok) {
                              setError(data.error || "Could not set code");
                              return;
                            }
                            setPeople(data.people || []);
                            setEditCode({ ...editCode, [person.id]: "" });
                          });
                      }}
                      className="text-xs font-semibold text-olive"
                    >
                      Set
                    </button>
                    {person.locked ? (
                      <button
                        type="button"
                        onClick={() => {
                          void fetch("/api/cook/people", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: person.id, unlock: true }),
                          })
                            .then((res) => res.json().then((data) => ({ res, data })))
                            .then(({ res, data }) => {
                              if (!res.ok) {
                                setError(data.error || "Could not unlock");
                                return;
                              }
                              setPeople(data.people || []);
                            });
                        }}
                        className="text-xs font-semibold text-pass"
                      >
                        Unlock
                      </button>
                    ) : null}
                    </div>
                    <PersonAllergies guestId={person.id} allergies={person.allergies || []} onPeople={(next) => setPeople(next as Person[])} />
                    <PersonEatStyle
                      guestId={person.id}
                      eatStyle={person.eatStyle || ""}
                      eatNote={person.eatNote || ""}
                      onPeople={(next) => setPeople(next as Person[])}
                    />
                    <PersonTaste taste={person.taste || { votes: 0, line: "", likes: [], skips: [] }} />
                  </li>
                ))}
              </ul>
            </section>
            <p className="text-sm text-muted">Add a cook on Like // Pass — Gordon Ramsay, Julia Child, a dish name. Photos and sources come from TheMealDB and Wikipedia.</p>
            </>
            )}
          </div>
        )}
        {error ? <p className="mt-4 text-sm text-pass">{error}</p> : null}
      </main>
      <HouseNav />
    </div>
  );
}
