import Key from "./Key";
import { Index } from "solid-js";
import { DELETE_TEXT, ENTER_TEXT } from "../constants";

export default function Keyboard() {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

  return (
    <>
      <div class="flex justify-center mb-1">
        <Index each={['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P']}>
          {(letter) => <Key letter={letter} />}
        </Index>
      </div>
      <div class="flex justify-center mb-1">
        <Index each={['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L']}>
          {(letter) => <Key letter={letter} />}
        </Index>
      </div>
      <div class="flex justify-center">
        <Key value={ENTER_TEXT} >
          {ENTER_TEXT}
        </Key>
        <Index each={['Z', 'X', 'C', 'V', 'B', 'N', 'M']}>
          {(letter) => <Key letter={letter} />}
        </Index>
        <Key value={DELETE_TEXT} >
          {DELETE_TEXT}
        </Key >
      </div >
    </>
  );
}
