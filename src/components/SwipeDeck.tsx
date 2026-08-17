"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { RecipeCard } from "@/components/RecipeCard";
import type { Direction, RecipeCard as Card } from "@/lib/types";
import { dropVoteCard } from "@/lib/vote-cache";

export function SwipeDeck<T extends { id: number } = Card>({
  initial,
  renderCard,
  voteUrl = "/api/swipe",
  voteBody,
  undoUrl = "/api/swipe/undo",
  reload,
  emptyTitle = "You're caught up for this week.",
  emptyHref = "/board",
  emptyLink = "Check the leaderboards",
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
  const reduce = useReducedMotion();
  const current = cards[0];
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  const sent = useRef(new Set<number>());
  const flingTop = useRef<(d: Direction) => void>(() => {});

  useEffect(() => {
    setCards((cur) => {
      if (!initial.length) return cur;
      if (!sent.current.size) return initial;
      const have = new Set(cur.map((row) => row.id));
      const extra = initial.filter((row) => !have.has(row.id) && !sent.current.has(row.id));
      return extra.length ? [...cur, ...extra] : cur;
    });
  }, [initial]);

  function gone(id: number) {
    dropVoteCard(id);
    setCards((c) => c.filter((row) => row.id !== id));
    setCanUndo(true);
    window.setTimeout(() => setCanUndo(false), 10000);
  }

  function vote(card: T, direction: Direction) {
    if (sent.current.has(card.id)) return;
    sent.current.add(card.id);
    setError("");
    void (async () => {
      try {
        const res = await fetch(voteUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(voteBody ? voteBody(card, direction) : { recipeId: card.id, direction }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Swipe failed");
      } catch (err) {
        sent.current.delete(card.id);
        setError(err instanceof Error ? err.message : "Swipe failed");
        setCards((c) => (c.some((row) => row.id === card.id) ? c : [card, ...c]));
      }
    })();
  }

  useEffect(() => {
    if (!reloadRef.current || cards.length > 3) return;
    let alive = true;
    void reloadRef.current().then((next) => {
      if (!alive || !next.length) return;
      setCards((cur) => {
        const have = new Set(cur.map((row) => row.id));
        const extra = next.filter((row) => !have.has(row.id) && !sent.current.has(row.id));
        return extra.length ? [...cur, ...extra] : cur;
      });
    });
    return () => {
      alive = false;
    };
  }, [cards.length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "j" || e.key === "J") flingTop.current("pass");
      if (e.key === "k" || e.key === "K") flingTop.current("like");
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
    sent.current.clear();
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
              flingTop={flingTop}
              onVote={(d) => vote(card, d)}
              onGone={() => gone(card.id)}
            >
              {renderCard ? renderCard(card) : <RecipeCard recipe={card as unknown as Card} />}
            </DeckCard>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-4 px-4 py-3">
        <button type="button" onClick={() => flingTop.current("pass")} className="h-14 min-w-28 rounded-full bg-pass px-6 text-sm font-semibold text-white">
          Pass
        </button>
        <button type="button" onClick={() => flingTop.current("like")} className="h-14 min-w-28 rounded-full bg-like px-6 text-sm font-semibold text-white">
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

/** Same commit as IsItTooSoon: short drag or a flick (`|x| * vx`). Vertical scroll does not vote. */
function swipeCommit(offset: { x: number; y: number }, velocity: { x: number }): Direction | null {
  if (Math.abs(offset.x) < Math.abs(offset.y)) return null;
  const power = Math.abs(offset.x) * velocity.x;
  if (offset.x > 48 || power > 2400) return "like";
  if (offset.x < -48 || power < -2400) return "pass";
  return null;
}

function DeckCard({
  top,
  offset,
  reduce,
  onVote,
  onGone,
  flingTop,
  children,
}: {
  top: boolean;
  offset: number;
  reduce: boolean;
  onVote: (d: Direction) => void;
  onGone: () => void;
  flingTop: { current: (d: Direction) => void };
  children: ReactNode;
}) {
  const controls = useDragControls();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-150, 150], [-15, 15]);
  const likeOp = useTransform(x, [0, 50], [0, 1]);
  const passOp = useTransform(x, [0, -50], [0, 1]);
  const flying = useRef(false);
  const justDragged = useRef(false);

  function snapHome() {
    if (flying.current) return;
    if (Math.abs(x.get()) < 2) return;
    void animate(x, 0, { type: "spring", stiffness: 500, damping: 36 });
  }

  async function fling(direction: Direction, velocity = 0) {
    if (flying.current) return;
    flying.current = true;
    onVote(direction);
    if (reduce) {
      onGone();
      return;
    }
    const dest = direction === "like" ? 560 : -560;
    await animate(x, dest, { type: "spring", stiffness: 380, damping: 32, velocity });
    onGone();
  }

  useEffect(() => {
    function onUp() {
      window.requestAnimationFrame(() => snapHome());
    }
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [x]);

  if (top) flingTop.current = (d) => void fling(d);

  return (
    <motion.div
      className="absolute inset-0 overflow-hidden touch-pan-y"
      style={{
        x: top ? x : 0,
        rotate: top && !reduce ? rotate : 0,
        scale: 1 - offset * 0.045,
        y: offset * 12,
        zIndex: 20 - offset,
        touchAction: "pan-y",
      }}
      drag={top ? "x" : false}
      dragControls={controls}
      dragListener={false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.25}
      dragMomentum={false}
      dragTransition={{ bounceStiffness: 350, bounceDamping: 30 }}
      onPointerDown={(e) => {
        if (!top) return;
        const mouse = e.pointerType === "mouse";
        const inRecipe = (e.target as HTMLElement).closest(".recipe-scroll");
        if (mouse && inRecipe) return;
        controls.start(e);
      }}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 8) justDragged.current = true;
        window.setTimeout(() => {
          justDragged.current = false;
        }, 250);
        const next = swipeCommit(info.offset, info.velocity);
        if (next) {
          void fling(next, info.velocity.x);
          return;
        }
        snapHome();
      }}
      onClickCapture={(e) => {
        if (!justDragged.current) return;
        e.preventDefault();
        e.stopPropagation();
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
      <div className="h-full">{children}</div>
    </motion.div>
  );
}
