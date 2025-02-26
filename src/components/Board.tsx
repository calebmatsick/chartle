import Cell from "./Cell";
import { For } from "solid-js";

const Board = () => {
  return (
    <>
      <Index each={guesses()}>
        {(guess, i) => (
          <CompletedRow isRevealing={isRevealing} guess={guess} key={i} />
        )}
      </Index>


      <Index each={empties()}>{() => <EmptyRow />}</Index>
    </>
  );
};

export default Board;
