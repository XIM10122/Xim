import { useEffect, useRef, useState } from "react";
import type { Card } from "../types";

type Props = {
  card: Card;
  scale: number;
  autoFocus: boolean;
  onMove: (id: string, x: number, y: number) => void;
  onChangeBody: (id: string, body: string) => void;
  onRaise: (id: string) => void;
  onRemove: (id: string) => void;
};

export function CardView({
  card,
  scale,
  autoFocus,
  onMove,
  onChangeBody,
  onRaise,
  onRemove,
}: Props) {
  const [editing, setEditing] = useState(autoFocus && card.kind === "note");
  const textarea = useRef<HTMLTextAreaElement>(null);
  // Where the pointer went down, and where the card was at that moment.
  const drag = useRef<{ px: number; py: number; cx: number; cy: number } | null>(null);

  useEffect(() => {
    if (editing) textarea.current?.focus();
  }, [editing]);

  function onPointerDown(e: React.PointerEvent) {
    // Let the textarea have its own clicks once we are editing.
    if (editing) return;
    e.stopPropagation();
    onRaise(card.id);
    drag.current = { px: e.clientX, py: e.clientY, cx: card.x, cy: card.y };
    (e.target as Element).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    // Screen pixels travelled become world units by dividing out the zoom.
    onMove(card.id, d.cx + (e.clientX - d.px) / scale, d.cy + (e.clientY - d.py) / scale);
  }

  function onPointerUp(e: React.PointerEvent) {
    drag.current = null;
    (e.target as Element).releasePointerCapture(e.pointerId);
  }

  return (
    <div
      className={`card card-${card.kind}`}
      style={{ left: card.x, top: card.y, width: card.w, minHeight: card.h }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (card.kind === "note") setEditing(true);
      }}
    >
      <button
        className="card-delete"
        title="Delete"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onRemove(card.id)}
      >
        ×
      </button>

      {card.kind === "note" &&
        (editing ? (
          <textarea
            ref={textarea}
            value={card.body}
            placeholder="…"
            onChange={(e) => onChangeBody(card.id, e.target.value)}
            onBlur={() => setEditing(false)}
          />
        ) : (
          <div className="card-body">{card.body || <span className="muted">Empty note</span>}</div>
        ))}

      {card.kind === "link" && (
        <a href={card.body} target="_blank" rel="noreferrer noopener" onPointerDown={(e) => e.stopPropagation()}>
          <div className="card-title">{card.title || card.body}</div>
          <div className="card-url">{hostOf(card.body)}</div>
        </a>
      )}

      {card.kind === "image" && <img src={card.body} alt="" draggable={false} />}
    </div>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
