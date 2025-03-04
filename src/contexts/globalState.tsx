import { createSignal, createContext, useContext, JSX, Accessor, Setter, onMount } from "solid-js";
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

export const GlobalStateProvider = (props: { children: JSX.Element }) => {
  const [isRevealing, setRevealing] = createSignal(false);
  const [currentGuess, setCurrentGuess] = createSignal("");
  const [guesses, setGuesses] = createSignal(loadGameStateFromLocalStorage());

  onMount(() => {
    const storedGuesses = loadGameStateFromLocalStorage();
    if (storedGuesses.length > 0) {
      setGuesses(storedGuesses);
    }
  });

  return (
    <GlobalStateContext.Provider
      value={{
        answer,
        isRevealing,
        setRevealing,
        currentGuess,
        setCurrentGuess,
        guesses,
        setGuesses,
      }}
    >
      {props.children}
    </GlobalStateContext.Provider>
  );
};

export const useGlobalState = () => {
  const context = useContext(GlobalStateContext);
  if (!context) {
    throw new Error("useGlobalState must be used within a GlobalStateProvider");
  }
  return context;
}
