"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const links = [
  { href: "/deck", label: "Vote" },
  { href: "/pantry", label: "Pantry" },
  { href: "/available", label: "Available" },
  { href: "/cooking", label: "Cooking" },
  { href: "/shopping", label: "Shopping" },
  { href: "/recipes", label: "Recipes" },
  { href: "/museum", label: "Cooked" },
  { href: "/suggestions", label: "Suggestions" },
];

export function HouseNav() {
  const path = usePathname();
  const [guestName, setGuestName] = useState("");

  useEffect(() => {
    let alive = true;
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

  const adminOn = path === "/cook" || path.startsWith("/cook/");
  const profileOn = path === "/profile" || path.startsWith("/profile/") || path === "/birthday";
  return (
    <>
    <Link
      href="/profile"
      aria-label="Profile"
      aria-current={profileOn ? "page" : undefined}
      className={`fixed right-[3.75rem] top-[calc(0.5rem+env(safe-area-inset-top,0px))] z-30 grid h-10 w-10 place-items-center rounded-xl border backdrop-blur ${profileOn ? "border-olive bg-olive text-white" : "border-rule bg-card/95 text-muted"}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="8" r="2.4" />
        <path d="M6.2 18c.7-2.6 2.6-4 5.8-4s5.1 1.4 5.8 4" />
      </svg>
    </Link>
    <Link
      href="/cook"
      aria-label="Admin"
      aria-current={adminOn ? "page" : undefined}
      className={`fixed right-3 top-[calc(0.5rem+env(safe-area-inset-top,0px))] z-30 grid h-10 w-10 place-items-center rounded-xl border backdrop-blur ${adminOn ? "border-olive bg-olive text-white" : "border-rule bg-card/95 text-muted"}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10.2 2.6h3.6l.4 1.9c.6.2 1.2.5 1.7.9l1.8-.7 2.5 2.5-.7 1.8c.4.5.7 1.1.9 1.7l1.9.4v3.6l-1.9.4c-.2.6-.5 1.2-.9 1.7l.7 1.8-2.5 2.5-1.8-.7c-.5.4-1.1.7-1.7.9l-.4 1.9h-3.6l-.4-1.9a7 7 0 0 1-1.7-.9l-1.8.7-2.5-2.5.7-1.8a7 7 0 0 1-.9-1.7L2.4 13.8V10.2l1.9-.4c.2-.6.5-1.2.9-1.7l-.7-1.8 2.5-2.5 1.8.7c.5-.4 1.1-.7 1.7-.9Zm1.8 6.2a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z"
        />
      </svg>
    </Link>
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-rule bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-lg items-center justify-end gap-3 px-3 py-1">
        {guestName ? (
          <Link href="/profile" className={`mr-auto truncate text-xs font-semibold ${profileOn ? "text-terracotta" : "text-muted"}`}>
            {guestName}
          </Link>
        ) : null}
        <button type="button" onClick={() => void logout()} className="shrink-0 text-xs font-semibold text-olive">
          Log out
        </button>
      </div>
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {links.map((link) => {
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
