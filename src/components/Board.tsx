import Cell from "./Cell";
import { For } from "solid-js";

export default function Board() {
  return (
    <div>
      <For>
        <Cell />
      </For>
    </div>
  );
}
