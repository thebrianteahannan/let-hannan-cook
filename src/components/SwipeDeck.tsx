"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { RecipeCard } from "@/components/RecipeCard";
import type { Direction, RecipeCard as Card } from "@/lib/types";

export function SwipeDeck<T extends { id: number } = Card>({
  initial,
  renderCard,
  voteUrl = "/api/swipe",
  voteBody,
  undoUrl = "/api/swipe/undo",
  reload,
  emptyTitle = "You're caught up for this week.",
  emptyHref = "/deck?view=board",
  emptyLink = "Check the leaderboards",
  dragClass = "recipe-drag",
}: {
  initial: T[];
  renderCard?: (item: T) => ReactNode;
  voteUrl?: string;
  voteBody?: (item: T, direction: Direction) => object;
  undoUrl?: string;
  reload?: () => Promise<T[]>;
  emptyTitle?: string;
  emptyHref?: string;
  emptyLink?: string;
  dragClass?: string;
}) {
  const [cards, setCards] = useState(initial);
  const [error, setError] = useState("");
  const [canUndo, setCanUndo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState<Direction | null>(null);
  const reduce = useReducedMotion();
  const current = cards[0];
  const voteRef = useRef<(d: Direction) => Promise<boolean>>(async () => false);

  async function vote(direction: Direction) {
    if (!current || busy) return false;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(voteUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(voteBody ? voteBody(current, direction) : { recipeId: current.id, direction }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Swipe failed");
      setCards((c) => c.slice(1));
      setCanUndo(true);
      window.setTimeout(() => setCanUndo(false), 10000);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Swipe failed");
      return false;
    } finally {
      setBusy(false);
    }
  }
  voteRef.current = vote;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "j" || e.key === "J") setNudge("pass");
      if (e.key === "k" || e.key === "K") setNudge("like");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function undo() {
    setError("");
    const res = await fetch(undoUrl, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Undo failed");
      return;
    }
    if (reload) {
      setCards(await reload());
    } else {
      const deck = await fetch("/api/deck");
      const body = await deck.json();
      setCards(body.recipes || []);
    }
    setCanUndo(false);
  }

  if (!current) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="font-serif text-3xl">{emptyTitle}</p>
        <a href={emptyHref} className="mt-4 text-terracotta underline">
          {emptyLink}
        </a>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {cards.slice(0, 3).reverse().map((card, i, arr) => {
          const top = i === arr.length - 1;
          return (
            <DeckCard
              key={card.id}
              top={top}
              offset={arr.length - 1 - i}
              reduce={Boolean(reduce)}
              locked={busy}
              nudge={top ? nudge : null}
              dragClass={dragClass}
              onVote={async (d) => {
                setNudge(null);
                return voteRef.current(d);
              }}
            >
              {renderCard ? renderCard(card) : <RecipeCard recipe={card as unknown as Card} />}
            </DeckCard>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-4 px-4 py-3">
        <button type="button" onClick={() => setNudge("pass")} className="h-14 min-w-28 rounded-full bg-pass px-6 text-sm font-semibold text-white">
          Pass
        </button>
        <button type="button" onClick={() => setNudge("like")} className="h-14 min-w-28 rounded-full bg-like px-6 text-sm font-semibold text-white">
          Like
        </button>
      </div>
      {canUndo ? (
        <button type="button" onClick={() => void undo()} className="pb-2 text-center text-sm text-muted underline">
          Undo last swipe
        </button>
      ) : null}
      {error ? <p className="px-4 pb-2 text-center text-sm text-pass">{error}</p> : null}
    </div>
  );
}

function DeckCard({
  top,
  offset,
  reduce,
  locked,
  nudge,
  onVote,
  dragClass,
  children,
}: {
  top: boolean;
  offset: number;
  reduce: boolean;
  locked: boolean;
  nudge: Direction | null;
  onVote: (d: Direction) => Promise<boolean>;
  dragClass: string;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-280, 280], [-16, 16]);
  const likeOp = useTransform(x, [50, 140], [0, 1]);
  const passOp = useTransform(x, [-140, -50], [1, 0]);
  const flying = useRef(false);

  async function fling(direction: Direction, velocity = 0) {
    if (flying.current || locked) return;
    flying.current = true;
    const dest = direction === "like" ? 560 : -560;
    if (reduce) {
      const ok = await onVote(direction);
      if (!ok) flying.current = false;
      return;
    }
    await animate(x, dest, { type: "spring", stiffness: 320, damping: 28, velocity });
    const ok = await onVote(direction);
    if (!ok) {
      flying.current = false;
      await animate(x, 0, { type: "spring", stiffness: 400, damping: 32 });
    }
  }

  useEffect(() => {
    if (nudge) void fling(nudge);
  }, [nudge]);

  return (
    <motion.div
      className="absolute inset-0"
      style={{
        x: top ? x : 0,
        rotate: top && !reduce ? rotate : 0,
        scale: 1 - offset * 0.045,
        y: offset * 12,
        zIndex: 20 - offset,
      }}
      drag={top && !locked ? "x" : false}
      dragControls={controls}
      dragListener={false}
      dragElastic={0.18}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        const far = Math.abs(info.offset.x) > 90;
        const fast = Math.abs(info.velocity.x) > 700;
        if (far || fast) {
          void fling(info.offset.x > 0 ? "like" : "pass", info.velocity.x);
          return;
        }
        void animate(x, 0, { type: "spring", stiffness: 500, damping: 36 });
      }}
    >
      {top ? (
        <>
          <motion.div style={{ opacity: likeOp }} className="pointer-events-none absolute right-5 top-5 z-20 rounded-md bg-like px-3 py-1 text-sm font-bold text-white">
            LIKE
          </motion.div>
          <motion.div style={{ opacity: passOp }} className="pointer-events-none absolute left-5 top-5 z-20 rounded-md bg-pass px-3 py-1 text-sm font-bold text-white">
            PASS
          </motion.div>
        </>
      ) : null}
      <div
        className="h-full"
        onPointerDown={(e) => {
          if (top && !locked && (e.target as HTMLElement).closest(`.${dragClass}`)) {
            controls.start(e);
          }
        }}
      >
        {children}
      </div>
    </motion.div>
  );
}
