"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { JoinStage } from "@/components/JoinStage";

type Person = { id: number; displayName: string; locked: boolean; admin: boolean; hasPin: boolean };

function chipClass(on: boolean, locked?: boolean) {
  return [
    "h-12 rounded-lg border px-4 text-sm font-semibold tracking-wide transition",
    on
      ? "border-terracotta bg-terracotta text-cream shadow-[0_0_24px_rgba(194,75,42,0.45)]"
      : "border-olive/50 bg-[#102016]/70 text-cream backdrop-blur-sm hover:border-[#6fbf4a]",
    locked ? "opacity-55" : "",
  ].join(" ");
}

export default function JoinPage() {
  const router = useRouter();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [adminPinLength, setAdminPinLength] = useState(2);
  const [guestId, setGuestId] = useState(0);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const pinRef = useRef<HTMLInputElement>(null);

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
        const n = Number(data.adminPinLength);
        if (Number.isInteger(n) && n > 0) setAdminPinLength(n);
      })
      .catch(() => setPeople([]));
  }, [router]);

  useEffect(() => {
    if (!guestId) return;
    const t = window.setTimeout(() => pinRef.current?.focus(), 50);
    return () => window.clearTimeout(t);
  }, [guestId]);

  const picked = people?.find((p) => p.id === guestId);
  const housePin = guestId === -1 || Boolean(picked && picked.admin && !picked.hasPin);
  const hasAdmin = Boolean(people?.some((p) => p.admin));
  const pinLen = housePin ? adminPinLength : 1;
  const hidePin = pinLen > 1;

  async function login(code: string) {
    if (submitting.current || code.length !== pinLen) return;
    submitting.current = true;
    setError("");
    try {
      if (housePin) {
        const res = await fetch("/api/cook/pin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: code }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Wrong admin code");
          setPin("");
          pinRef.current?.focus();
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
        body: JSON.stringify({ guestId, pin: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not join");
        setPin("");
        pinRef.current?.focus();
        if (data.error?.includes("Locked") && people) {
          setPeople(people.map((p) => (p.id === guestId ? { ...p, locked: true } : p)));
        }
        return;
      }
      router.push("/cooking");
    } finally {
      submitting.current = false;
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void login(pin);
  }

  function onPinChange(raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, pinLen);
    setPin(next);
    if (next.length === pinLen) void login(next);
  }

  const status = !people
    ? "Syncing house"
    : guestId
      ? housePin
        ? "Awaiting house PIN"
        : `Awaiting ${picked?.displayName || "code"}`
      : "Select identity";

  if (!people) {
    return (
      <JoinStage status={status}>
        <p className="font-mono text-xs uppercase tracking-[0.35em] text-gold/80">Syncing the house…</p>
        <div className="mt-4 h-px w-40 bg-gold/40">
          <div className="join-hud-bar h-px bg-terracotta" />
        </div>
      </JoinStage>
    );
  }

  return (
    <JoinStage status={status}>
      <p className="join-rise font-mono text-[11px] font-semibold uppercase tracking-[0.32em] text-terracotta">
        Culinary uplink
      </p>
      <h1 className="mt-3 text-center font-serif text-5xl leading-tight text-cream drop-shadow-[0_0_28px_rgba(196,160,90,0.28)]">
        Let Hannan Cook
      </h1>
      <div className="mt-4 h-px w-24 bg-gradient-to-r from-transparent via-terracotta to-transparent" aria-hidden />
      <p className="mt-3 max-w-sm text-center text-base text-cream/70">
        {housePin
          ? "Enter the house admin code. It signs you in when the last digit is in."
          : people.length
            ? "Pick your name and enter your code. It signs you in when the last digit is in."
            : "Ask Brian to add you."}
      </p>
      <form onSubmit={onSubmit} className="mt-8 w-full">
        <div className="flex flex-wrap justify-center gap-2">
          {!hasAdmin ? (
            <button
              type="button"
              onClick={() => {
                setGuestId(-1);
                setPin("");
                setError("");
              }}
              className={chipClass(guestId === -1)}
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
              className={chipClass(guestId === person.id, person.locked)}
            >
              {person.displayName}
              {person.locked ? " · locked" : ""}
            </button>
          ))}
        </div>
        {guestId ? (
          <>
            <label className="mt-6 block text-center font-mono text-[11px] uppercase tracking-[0.28em] text-gold" htmlFor="pin">
              {housePin ? "Admin code" : "Your code"}
            </label>
            <div className="relative mx-auto mt-3 max-w-xs">
              <div className="pointer-events-none flex justify-center gap-2" aria-hidden>
                {Array.from({ length: pinLen }, (_, i) => (
                  <span
                    key={i}
                    className={`flex h-14 w-11 items-center justify-center rounded-md border font-mono text-2xl ${
                      pin[i]
                        ? "border-terracotta bg-terracotta/20 text-cream shadow-[0_0_16px_rgba(194,75,42,0.35)]"
                        : "border-gold/30 bg-[#10140f]/80 text-gold/40"
                    }`}
                  >
                    {pin[i] ? (hidePin ? "●" : pin[i]) : ""}
                  </span>
                ))}
              </div>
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
                className={`absolute inset-0 h-14 w-full cursor-text bg-transparent text-center text-2xl tracking-[0.6em] text-transparent caret-terracotta placeholder-transparent ${hidePin ? "[-webkit-text-security:disc]" : ""}`}
                placeholder={"•".repeat(pinLen)}
              />
            </div>
            {error ? <p className="mt-3 text-center text-sm text-pass">{error}</p> : null}
          </>
        ) : null}
      </form>
    </JoinStage>
  );
}
