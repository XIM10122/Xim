# Garden

An infinite canvas you drop things onto. Notes, links, images — arranged by hand,
in space, because that is how you remember where you put them.

This is step one of something Eden-shaped, built for one person. No accounts,
no sharing, no billing. Everything lives in your own browser.

## Running it

```bash
npm install
npm run dev
```

Then open the address it prints.

## Using it

| | |
|---|---|
| New note | Double-click the background, or the **Note** button |
| Move a card | Drag it |
| Edit a note | Double-click it |
| Pan | Drag the background |
| Zoom | Scroll or pinch — it zooms toward the pointer |
| Add a link | Paste a URL |
| Add an image | Paste an image |
| Delete | Hover a card, click the × |

## How it is put together

```
src/
  types.ts              the shape of a board
  store/persistence.ts  the only file that knows about storage
  store/useBoard.ts     board state, and when it gets written
  canvas/Canvas.tsx     pan, zoom, paste, the world transform
  canvas/CardView.tsx   one card, and dragging it
```

Cards hold **world** coordinates, which never change when you pan or zoom.
The viewport (`scale`, `x`, `y`) turns those into screen positions in one
place, `Canvas.tsx`. Keeping that conversion in a single spot is what stops
zoom-and-drag bugs, so it is worth protecting as this grows.

## What comes next, roughly in order

1. **IndexedDB instead of localStorage.** localStorage caps out near 5 MB, so a
   handful of pasted images will fill it. Only `store/persistence.ts` changes.
2. **Link previews.** Title, description and thumbnail, so a pasted link stops
   being a bare URL. Needs a small server — the browser cannot fetch other
   sites directly.
3. **Selection and grouping.** Drag a box around several cards, move them
   together.
4. **Search.** Once there are more cards than fit on a screen.
5. **AI over the board.** Ask questions about what is on the canvas.

Sync across devices is deliberately last. That is where a CRDT comes in
(Eden uses [Loro](https://loro.dev)), and it is a large piece of work — worth
doing only once one machine's worth of this is genuinely being used.
