import { useCallback, useRef, useState } from "react";
import type { Board, CardKind, Viewport } from "../types";
import { CardView } from "./CardView";

const MIN_SCALE = 0.15;
const MAX_SCALE = 4;

type Props = {
  board: Board;
  addCard: (kind: CardKind, x: number, y: number, body?: string, title?: string) => string;
  updateCard: (id: string, patch: { x?: number; y?: number; body?: string }) => void;
  removeCard: (id: string) => void;
  raiseCard: (id: string) => void;
  setViewport: (next: Viewport | ((v: Viewport) => Viewport)) => void;
};

export function Canvas({ board, addCard, updateCard, removeCard, raiseCard, setViewport }: Props) {
  const { viewport: vp } = board;
  const root = useRef<HTMLDivElement>(null);
  const pan = useRef<{ px: number; py: number; vx: number; vy: number } | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  /** Screen pixels (relative to the canvas element) to world units. */
  const toWorld = useCallback(
    (clientX: number, clientY: number) => {
      const box = root.current?.getBoundingClientRect();
      const sx = clientX - (box?.left ?? 0);
      const sy = clientY - (box?.top ?? 0);
      return { x: (sx - vp.x) / vp.scale, y: (sy - vp.y) / vp.scale };
    },
    [vp],
  );

  function onWheel(e: React.WheelEvent) {
    // Trackpad pinch arrives as a wheel event with ctrlKey set; a plain wheel
    // scrolls the board. Both end up as a zoom here, which is what a canvas
    // wants — panning is dragging.
    const box = root.current?.getBoundingClientRect();
    const sx = e.clientX - (box?.left ?? 0);
    const sy = e.clientY - (box?.top ?? 0);

    setViewport((v) => {
      const factor = Math.exp(-e.deltaY * 0.0015);
      const scale = clamp(v.scale * factor, MIN_SCALE, MAX_SCALE);
      // Keep whatever is under the cursor pinned there.
      const wx = (sx - v.x) / v.scale;
      const wy = (sy - v.y) / v.scale;
      return { scale, x: sx - wx * scale, y: sy - wy * scale };
    });
  }

  function onPointerDown(e: React.PointerEvent) {
    // Only a press on the background pans; cards stop propagation themselves.
    pan.current = { px: e.clientX, py: e.clientY, vx: vp.x, vy: vp.y };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setFocusId(null);
  }

  function onPointerMove(e: React.PointerEvent) {
    const p = pan.current;
    if (!p) return;
    setViewport((v) => ({ ...v, x: p.vx + (e.clientX - p.px), y: p.vy + (e.clientY - p.py) }));
  }

  function onPointerUp(e: React.PointerEvent) {
    pan.current = null;
    (e.currentTarget as Element).releasePointerCapture(e.pointerId);
  }

  function onDoubleClick(e: React.MouseEvent) {
    const w = toWorld(e.clientX, e.clientY);
    setFocusId(addCard("note", w.x, w.y));
  }

  function onPaste(e: React.ClipboardEvent) {
    const centre = toWorld(
      (root.current?.getBoundingClientRect().left ?? 0) + (root.current?.clientWidth ?? 0) / 2,
      (root.current?.getBoundingClientRect().top ?? 0) + (root.current?.clientHeight ?? 0) / 2,
    );

    const file = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
    if (file) {
      e.preventDefault();
      const reader = new FileReader();
      reader.onload = () => addCard("image", centre.x, centre.y, String(reader.result));
      reader.readAsDataURL(file);
      return;
    }

    const text = e.clipboardData.getData("text/plain").trim();
    if (!text) return;
    e.preventDefault();
    addCard(isUrl(text) ? "link" : "note", centre.x, centre.y, text);
  }

  return (
    <div
      ref={root}
      className="canvas"
      tabIndex={0}
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={onDoubleClick}
      onPaste={onPaste}
      style={{
        // The dot grid is part of the viewport, so it pans and zooms with it.
        backgroundSize: `${24 * vp.scale}px ${24 * vp.scale}px`,
        backgroundPosition: `${vp.x}px ${vp.y}px`,
      }}
    >
      <div
        className="world"
        style={{ transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.scale})` }}
      >
        {board.cards.map((card) => (
          <CardView
            key={card.id}
            card={card}
            scale={vp.scale}
            autoFocus={card.id === focusId}
            onMove={(id, x, y) => updateCard(id, { x, y })}
            onChangeBody={(id, body) => updateCard(id, { body })}
            onRaise={raiseCard}
            onRemove={removeCard}
          />
        ))}
      </div>

      {board.cards.length === 0 && (
        <div className="empty">Double-click anywhere to start. Paste a link or an image.</div>
      )}
    </div>
  );
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function isUrl(text: string): boolean {
  try {
    const u = new URL(text);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
