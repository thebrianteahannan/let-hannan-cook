"use client";

import { useEffect, useRef } from "react";

/** Keep a hidden list’s scroll when a recipe is open, then restore it on Back. */
export function useKeepSpot(away: boolean) {
  const y = useRef(0);
  const wasAway = useRef(away);
  const restore = useRef(false);

  if (away && !wasAway.current && typeof window !== "undefined") {
    y.current = window.scrollY;
  }
  if (!away && wasAway.current) restore.current = true;
  wasAway.current = away;

  useEffect(() => {
    if (away) {
      window.scrollTo(0, 0);
      return;
    }
    if (!restore.current) return;
    restore.current = false;
    const top = y.current;
    window.scrollTo(0, top);
    const id = requestAnimationFrame(() => window.scrollTo(0, top));
    return () => cancelAnimationFrame(id);
  }, [away]);
}
