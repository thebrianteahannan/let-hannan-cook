"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { scheduleHousePrefetch } from "@/lib/idle-prefetch";

const links = [
  { href: "/deck", label: "Like // Pass" },
  { href: "/board", label: "Leaderboards" },
  { href: "/pantry", label: "My Food" },
  { href: "/available", label: "Ideas" },
  { href: "/cooking", label: "Menu" },
  { href: "/shopping", label: "Shopping" },
  { href: "/recipes", label: "Recipes" },
  { href: "/museum", label: "Cooked" },
  { href: "/suggestions", label: "Suggestions" },
];

export function HouseNav() {
  const path = usePathname();
  const [guestName, setGuestName] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive) return;
        setGuestName(data?.guest?.displayName || "");
        if (data?.guest?.id) scheduleHousePrefetch();
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.assign("/");
  }

  const adminOn = path === "/cook" || path.startsWith("/cook/");
  const profileOn = path === "/profile" || path.startsWith("/profile/") || path === "/birthday";
  const icon = `fixed top-[calc(0.5rem+env(safe-area-inset-top,0px))] z-50 grid h-10 w-10 place-items-center rounded-xl border backdrop-blur`;
  const profile = `fixed top-[calc(0.5rem+env(safe-area-inset-top,0px))] z-50 flex h-10 items-center gap-1.5 rounded-xl border px-2 backdrop-blur ${guestName ? "max-w-[9.5rem]" : "w-10 justify-center px-0"}`;

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="house-menu"
        onClick={() => setOpen((on) => !on)}
        className={`${icon} left-3 ${open ? "border-olive bg-olive text-white" : "border-rule bg-card/95 text-muted"}`}
      >
        {open ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M5 7h14M5 12h14M5 17h14" />
          </svg>
        )}
      </button>
      <Link
        href="/profile"
        aria-label={guestName ? `${guestName} · Profile` : "Profile"}
        aria-current={profileOn ? "page" : undefined}
        className={`${profile} right-[3.75rem] ${profileOn ? "border-olive bg-olive text-white" : "border-rule bg-card/95 text-muted"}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="8" r="2.4" />
          <path d="M6.2 18c.7-2.6 2.6-4 5.8-4s5.1 1.4 5.8 4" />
        </svg>
        {guestName ? <span className="min-w-0 truncate text-xs font-semibold">{guestName}</span> : null}
      </Link>
      <Link
        href="/cook"
        aria-label="Admin"
        aria-current={adminOn ? "page" : undefined}
        className={`${icon} right-3 ${adminOn ? "border-olive bg-olive text-white" : "border-rule bg-card/95 text-muted"}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M10.2 2.6h3.6l.4 1.9c.6.2 1.2.5 1.7.9l1.8-.7 2.5 2.5-.7 1.8c.4.5.7 1.1.9 1.7l1.9.4v3.6l-1.9.4c-.2.6-.5 1.2-.9 1.7l.7 1.8-2.5 2.5-1.8-.7c-.5.4-1.1.7-1.7.9l-.4 1.9h-3.6l-.4-1.9a7 7 0 0 1-1.7-.9l-1.8.7-2.5-2.5.7-1.8a7 7 0 0 1-.9-1.7L2.4 13.8V10.2l1.9-.4c.2-.6.5-1.2.9-1.7l-.7-1.8 2.5-2.5 1.8.7c.5-.4 1.1-.7 1.7-.9Zm1.8 6.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z"
          />
        </svg>
      </Link>
      {open ? (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-40 bg-ink/40" onClick={() => setOpen(false)} />
          <nav
            id="house-menu"
            className="fixed inset-y-0 left-0 z-50 flex w-[min(18rem,86vw)] flex-col border-r border-rule bg-card pt-[calc(3.75rem+env(safe-area-inset-top,0px))] shadow-lg"
          >
            {guestName ? (
              <Link href="/profile" className={`mx-3 truncate rounded-lg px-3 py-2 text-sm font-semibold ${profileOn ? "text-terracotta" : "text-olive"}`}>
                {guestName}
              </Link>
            ) : null}
            <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
              {links.map((link) => {
                const on = path === link.href || path.startsWith(`${link.href}/`);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`flex h-12 items-center rounded-lg px-3 text-base font-semibold ${on ? "bg-terracotta/10 text-terracotta" : "text-ink"}`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => void logout()}
              className="mx-3 mb-[max(1rem,env(safe-area-inset-bottom))] h-12 rounded-lg text-left px-3 text-sm font-semibold text-olive"
            >
              Log out
            </button>
          </nav>
        </>
      ) : null}
    </>
  );
}
