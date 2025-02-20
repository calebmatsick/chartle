import Key from "./Key";

export default function Keyboard() {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

  return (
    <div class="grid grid-cols-6 gap-4">
      {letters.map((letter) => (
        <Key>{letter}</Key>
      ))}
    </div>
  );
}
