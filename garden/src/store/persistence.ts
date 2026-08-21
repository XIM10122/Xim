import type { Board } from "../types";
import { EMPTY_BOARD } from "../types";

// ---------------------------------------------------------------------------
// The whole persistence surface is these two functions, deliberately.
//
// Right now it is localStorage, which is the wrong long-term answer: it caps
// out around 5 MB, so pasted images will fill it, and it cannot merge two
// edits. The plan is to swap the body of this file for IndexedDB, and later
// for a CRDT document (Loro is what Eden uses) once more than one device is
// involved. Nothing outside this file knows how storage works, so that swap
// stays a one-file change.
// ---------------------------------------------------------------------------

const KEY = "garden.board.v1";

export function loadBoard(): Board {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY_BOARD;
    const parsed = JSON.parse(raw) as Board;
    if (!Array.isArray(parsed.cards)) return EMPTY_BOARD;
    return { cards: parsed.cards, viewport: parsed.viewport ?? EMPTY_BOARD.viewport };
  } catch {
    // A corrupt board should not mean a blank screen forever, but it also
    // should not be silently overwritten — leave the bad value in place.
    return EMPTY_BOARD;
  }
}

export function saveBoard(board: Board): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(board));
  } catch (err) {
    // Almost always the quota, almost always a pasted image.
    console.warn("Could not save the board:", err);
  }
}
