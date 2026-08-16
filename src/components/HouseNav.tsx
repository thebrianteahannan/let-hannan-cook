"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const links = [
  { href: "/deck", label: "Vote" },
  { href: "/board", label: "Leaderboards" },
  { href: "/pantry", label: "Pantry" },
  { href: "/available", label: "Available" },
  { href: "/cooking", label: "Cooking" },
  { href: "/shopping", label: "Shopping" },
  { href: "/recipes", label: "Recipes" },
  { href: "/museum", label: "Cooked" },
  { href: "/suggestions", label: "Suggestions" },
  { href: "/birthday", label: "Birthday" },
];

export function HouseNav() {
  const path = usePathname();
  const [showBoard, setShowBoard] = useState(false);
  const [guestName, setGuestName] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/board/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive || !data) return;
        setShowBoard(Object.values(data).some(Boolean));
      })
      .catch(() => {});
    fetch("/api/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive) return;
        setGuestName(data?.guest?.displayName || "");
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [path]);

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.assign("/");
  }

  const shown = links.filter((link) => link.href !== "/board" || showBoard);
  const adminOn = path === "/cook" || path.startsWith("/cook/");
  return (
    <>
    <Link
      href="/cook"
      aria-label="Admin"
      aria-current={adminOn ? "page" : undefined}
      className={`fixed right-3 top-[calc(0.5rem+env(safe-area-inset-top,0px))] z-30 grid h-10 w-10 place-items-center rounded-xl border backdrop-blur ${adminOn ? "border-olive bg-olive text-white" : "border-rule bg-card/95 text-muted"}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6.2 6.2l1.6 1.6M16.2 16.2l1.6 1.6M6.2 17.8l1.6-1.6M16.2 7.8l1.6-1.6" />
      </svg>
    </Link>
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-rule bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-lg items-center justify-end gap-3 px-3 py-1">
        {guestName ? <p className="mr-auto truncate text-xs text-muted">{guestName}</p> : null}
        <button type="button" onClick={() => void logout()} className="shrink-0 text-xs font-semibold text-olive">
          Log out
        </button>
      </div>
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {shown.map((link) => {
          const on = path === link.href || path.startsWith(`${link.href}/`);
          return (
            <li key={link.href} className="sm:flex-1">
              <Link
                href={link.href}
                className={`flex h-12 items-center justify-center px-1 text-[11px] font-semibold sm:text-sm ${on ? "text-terracotta" : "text-muted"}`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
    </>
  );
}
