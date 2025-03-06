const GAME_STATE_KEY = 'gameState';

type GameState = {
	guuesses: string[];
	answer: string;
};

export const saveGameStateToLocalStorage = (state: GameState) => {
	localStorage.setItem(GAME_STATE_KEY, JSON.stringify(state));
};

export const loadGameStateFromLocalStorage = (): GameState | null => {
	const storedState = localStorage.getItem(GAME_STATE_KEY);
	if (!storedState) {
		return null;
	}
	return JSON.parse(storedState);
};
