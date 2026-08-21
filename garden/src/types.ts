export type CardKind = "note" | "link" | "image";

export type Card = {
  id: string;
  kind: CardKind;
  /** World coordinates — independent of pan and zoom. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Note body, link URL, or image data URL depending on `kind`. */
  body: string;
  /** Link cards only: the page title, once we know it. */
  title?: string;
  createdAt: number;
};

export type Viewport = {
  /** Screen pixels per world unit. */
  scale: number;
  /** Screen-space offset of the world origin. */
  x: number;
  y: number;
};

export type Board = {
  cards: Card[];
  viewport: Viewport;
};

export const EMPTY_BOARD: Board = {
  cards: [],
  viewport: { scale: 1, x: 0, y: 0 },
};
