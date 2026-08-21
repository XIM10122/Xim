import { Canvas } from "./canvas/Canvas";
import { useBoard } from "./store/useBoard";

export function App() {
  const { board, addCard, updateCard, removeCard, raiseCard, setViewport } = useBoard();

  /** Drop a new card near the middle of whatever is currently on screen. */
  function addAtCentre(kind: "note" | "link" | "image") {
    const { scale, x, y } = board.viewport;
    addCard(kind, (window.innerWidth / 2 - x) / scale, (window.innerHeight / 2 - y) / scale);
  }

  return (
    <div className="app">
      <header className="bar">
        <span className="brand">Garden</span>
        <button onClick={() => addAtCentre("note")}>Note</button>
        <button onClick={() => setViewport({ scale: 1, x: 0, y: 0 })}>Reset view</button>
        <span className="count">
          {board.cards.length} {board.cards.length === 1 ? "card" : "cards"} ·{" "}
          {Math.round(board.viewport.scale * 100)}%
        </span>
      </header>
      <Canvas
        board={board}
        addCard={addCard}
        updateCard={updateCard}
        removeCard={removeCard}
        raiseCard={raiseCard}
        setViewport={setViewport}
      />
    </div>
  );
}
