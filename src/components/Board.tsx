import Cell from "./Cell";
import { Show, Index } from "solid-js";


const Board = () => {
  return (
    <>
      <Index each={guesses()}>
        {(guess, i) => (
          <CompletedRow isRevealing={isRevealing} guess={guess} key={i} />
        )}
      </Index>

      <Show when={guesses().length < MAX_GUESSES}>
        <CurrentRow guess={currentGuess()} />
      </Show>

      <Index each={empties()}>{() => <EmptyRow />}</Index>
    </>
  );
};

export default Board;
