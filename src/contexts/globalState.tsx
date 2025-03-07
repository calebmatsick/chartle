import { createSignal, createContext, useContext, Component, JSX, Accessor, Setter, onMount } from "solid-js";
import { loadGameStateFromLocalStorage } from "utils/localStorage";
import { solution as answer } from "utils/words";

type Context = {
  answer: string;

  isRevealing: Accessor<boolean>;
  setRevealing: Setter<boolean>;

  currentGuess: Accessor<string>;
  setCurrentGuess: Setter<string>;

  guesses: Accessor<string[]>;
  setGuesses: Setter<string[]>;
};

const GlobalStateContext = createContext<Context>();

export const GlobalStateProvider: Component<{ children: JSX.Element }> = (props) => {
  const [isRevealing, setRevealing] = createSignal(false);
  const [currentGuess, setCurrentGuess] = createSignal("");
  const [guesses, setGuesses] = createSignal<string[]>([]);

  const store: Context = {
    answer,
    isRevealing,
    setRevealing,
    currentGuess,
    setCurrentGuess,
    guesses,
    setGuesses,
  };

  onMount(() => {
    const storedGuesses = loadGameStateFromLocalStorage();
    if (storedGuesses?.answer === answer) {
      setGuesses(storedGuesses.guesses);
    }
  });

  return <GlobalStateContext.Provider value={store}>{props.children}</GlobalStateContext.Provider>
};

export const useGlobalState = () => {
  const context = useContext(GlobalStateContext);
  if (!context) {
    throw new Error("useGlobalState must be used within a GlobalStateProvider");
  }
  return context;
}
