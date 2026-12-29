export type Difficulty = 'standard' | 'hard';

export interface StockMetadata {
  ticker: string;
  name: string;
  sector: string;
  subIndustry: string;
  exchange: string;
  marketCap: number;
  revenue: number;
  employees: number;
  peRatio: number | null;
  foundedYear: number;
  sp500: boolean;
  popular: boolean;
  chartId: string;
  summary: string;
}

export interface ChartData {
  dates: string[];
  closes: number[];
  startPrice: number;
  endPrice: number;
  changePct: number;
  high: number;
  low: number;
}

export type ClueStatus = 'correct' | 'close' | 'miss';
export type ClueDirection = 'higher' | 'lower' | 'equal' | 'none';

export interface ClueResult {
  status: ClueStatus;
  direction: ClueDirection;
  displayValue: string;
  tooltip: string;
}

export interface GuessEvaluation {
  stock: StockMetadata;
  isWin: boolean;
  sector: ClueResult;
  marketCap: ClueResult;
  revenue: ClueResult;
  employees: ClueResult;
  peRatio: ClueResult;
  foundedYear: ClueResult;
}

export interface DailyGameState {
  dateKey: string;
  puzzleNumber: number;
  difficulty: Difficulty;
  targetTicker: string;
  guesses: string[];
  status: 'playing' | 'won' | 'lost';
}

export interface StatsState {
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  maxStreak: number;
  distribution: number[];
  lastCompletedDate: string | null;
  lastWonDate: string | null;
}
