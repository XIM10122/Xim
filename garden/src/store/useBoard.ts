import { useCallback, useEffect, useRef, useState } from "react";
import type { Board, Card, CardKind, Viewport } from "../types";
import { loadBoard, saveBoard } from "./persistence";

// A plain debounce loses everything if the board never goes quiet: typing,
// dragging and zooming all land inside the window, so the timer keeps getting
// pushed back and the save never runs. MAX_WAIT_MS is the backstop — however
// busy the board is, it is written at least this often.
const SAVE_DEBOUNCE_MS = 300;
const SAVE_MAX_WAIT_MS = 2000;

function newId(): string {
  return crypto.randomUUID();
}

const DEFAULT_SIZE: Record<CardKind, { w: number; h: number }> = {
  note: { w: 260, h: 160 },
  link: { w: 300, h: 120 },
  image: { w: 320, h: 240 },
};

export function useBoard() {
  const [board, setBoard] = useState<Board>(loadBoard);

  const timer = useRef<number | undefined>(undefined);
  /** When the currently pending run of changes started. */
  const pendingSince = useRef<number | null>(null);
  /** Always the newest board, readable from an unload handler. */
  const latest = useRef(board);
  latest.current = board;

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    pendingSince.current = null;
    saveBoard(latest.current);
  }, []);

  useEffect(() => {
    const now = Date.now();
    pendingSince.current ??= now;
    const waited = now - pendingSince.current;
    const delay = Math.min(SAVE_DEBOUNCE_MS, Math.max(0, SAVE_MAX_WAIT_MS - waited));

    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, delay);
    return () => window.clearTimeout(timer.current);
  }, [board, flush]);

  // Closing the tab, reloading, or switching away on mobile must not drop the
  // last few seconds of work. `pagehide` is the one that fires reliably on iOS.
  useEffect(() => {
    const onHide = () => saveBoard(latest.current);
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  const addCard = useCallback(
    (kind: CardKind, x: number, y: number, body = "", title?: string) => {
      const id = newId();
      setBoard((b) => ({
        ...b,
        cards: [
          ...b.cards,
          { id, kind, x, y, ...DEFAULT_SIZE[kind], body, title, createdAt: Date.now() },
        ],
      }));
      return id;
    },
    [],
  );

  const updateCard = useCallback((id: string, patch: Partial<Card>) => {
    setBoard((b) => ({
      ...b,
      cards: b.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const removeCard = useCallback((id: string) => {
    setBoard((b) => ({ ...b, cards: b.cards.filter((c) => c.id !== id) }));
  }, []);

  /** Bring a card to the front by moving it to the end of the paint order. */
  const raiseCard = useCallback((id: string) => {
    setBoard((b) => {
      const card = b.cards.find((c) => c.id === id);
      if (!card || b.cards[b.cards.length - 1]?.id === id) return b;
      return { ...b, cards: [...b.cards.filter((c) => c.id !== id), card] };
    });
  }, []);

  const setViewport = useCallback((next: Viewport | ((v: Viewport) => Viewport)) => {
    setBoard((b) => ({
      ...b,
      viewport: typeof next === "function" ? next(b.viewport) : next,
    }));
  }, []);

  return { board, addCard, updateCard, removeCard, raiseCard, setViewport };
}
