import type { DailyGameState, Difficulty, StatsState } from '../types/stock';
import { getMaxGuesses, getPreviousDateKey } from './daily';

const DIFFICULTY_STORAGE_KEY = 'chartle_difficulty_v1';
const LEGACY_DAILY_STORAGE_KEY = 'chartle_daily_v1';
const LEGACY_STATS_STORAGE_KEY = 'chartle_stats_v1';

function dailyKeyFor(difficulty: Difficulty): string {
  return `chartle_daily_v1_${difficulty}`;
}

function statsKeyFor(difficulty: Difficulty): string {
  return `chartle_stats_v1_${difficulty}`;
}

function emptyDistribution(length: number): number[] {
  return Array.from({ length }, () => 0);
}

function normalizeDistribution(raw: unknown, length: number): number[] {
  const base = emptyDistribution(length);
  if (!Array.isArray(raw)) return base;
  for (let i = 0; i < Math.min(raw.length, length); i += 1) {
    const val = raw[i];
    base[i] = typeof val === 'number' && val >= 0 ? val : 0;
  }
  return base;
}

function emptyStats(difficulty: Difficulty): StatsState {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    maxStreak: 0,
    distribution: emptyDistribution(getMaxGuesses(difficulty)),
    lastCompletedDate: null,
    lastWonDate: null,
  };
}

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadDifficulty(): Difficulty {
  const storage = getSafeStorage();
  if (!storage) return 'standard';
  try {
    const raw = storage.getItem(DIFFICULTY_STORAGE_KEY);
    return raw === 'hard' ? 'hard' : 'standard';
  } catch {
    return 'standard';
  }
}

export function saveDifficulty(difficulty: Difficulty): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(DIFFICULTY_STORAGE_KEY, difficulty);
  } catch {
    // Ignore storage errors
  }
}

export function loadDailyState(
  dateKey: string,
  difficulty: Difficulty,
): DailyGameState | null {
  const storage = getSafeStorage();
  if (!storage) return null;

  try {
    let raw = storage.getItem(dailyKeyFor(difficulty));
    if (!raw && difficulty === 'hard') {
      raw = storage.getItem(LEGACY_DAILY_STORAGE_KEY);
    }
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<DailyGameState>;
    if (
      parsed.dateKey !== dateKey ||
      typeof parsed.targetTicker !== 'string' ||
      typeof parsed.puzzleNumber !== 'number' ||
      !Array.isArray(parsed.guesses) ||
      (parsed.status !== 'playing' && parsed.status !== 'won' && parsed.status !== 'lost')
    ) {
      return null;
    }
    return {
      dateKey: parsed.dateKey,
      puzzleNumber: parsed.puzzleNumber,
      difficulty:
        parsed.difficulty === 'hard' || parsed.difficulty === 'standard'
          ? parsed.difficulty
          : difficulty,
      targetTicker: parsed.targetTicker,
      guesses: parsed.guesses.filter((g): g is string => typeof g === 'string'),
      status: parsed.status,
    };
  } catch {
    return null;
  }
}

export function saveDailyState(state: DailyGameState): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(dailyKeyFor(state.difficulty), JSON.stringify(state));
  } catch {
    // Ignore quota / privacy mode write errors
  }
}

export function loadStats(difficulty: Difficulty): StatsState {
  const storage = getSafeStorage();
  if (!storage) return emptyStats(difficulty);

  try {
    let raw = storage.getItem(statsKeyFor(difficulty));
    if (!raw && difficulty === 'hard') {
      raw = storage.getItem(LEGACY_STATS_STORAGE_KEY);
    }
    if (!raw) return emptyStats(difficulty);

    const parsed = JSON.parse(raw) as Partial<StatsState>;
    const maxGuesses = getMaxGuesses(difficulty);

    return {
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      gamesWon: typeof parsed.gamesWon === 'number' ? parsed.gamesWon : 0,
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      maxStreak: typeof parsed.maxStreak === 'number' ? parsed.maxStreak : 0,
      distribution: normalizeDistribution(parsed.distribution, maxGuesses),
      lastCompletedDate:
        typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
      lastWonDate: typeof parsed.lastWonDate === 'string' ? parsed.lastWonDate : null,
    };
  } catch {
    return emptyStats(difficulty);
  }
}

export function saveStats(stats: StatsState, difficulty: Difficulty): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(statsKeyFor(difficulty), JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export function recordGameCompletion(
  stats: StatsState,
  dateKey: string,
  won: boolean,
  guessCount: number,
  difficulty: Difficulty,
): StatsState {
  if (stats.lastCompletedDate === dateKey) {
    return stats;
  }

  const maxGuesses = getMaxGuesses(difficulty);
  const nextDist = normalizeDistribution(stats.distribution, maxGuesses);
  if (won && guessCount >= 1 && guessCount <= maxGuesses) {
    nextDist[guessCount - 1] += 1;
  }

  const prevDate = getPreviousDateKey(dateKey);
  const nextCurrentStreak = won
    ? stats.lastWonDate === prevDate
      ? stats.currentStreak + 1
      : 1
    : 0;

  const nextStats: StatsState = {
    gamesPlayed: stats.gamesPlayed + 1,
    gamesWon: stats.gamesWon + (won ? 1 : 0),
    currentStreak: nextCurrentStreak,
    maxStreak: Math.max(stats.maxStreak, nextCurrentStreak),
    distribution: nextDist,
    lastCompletedDate: dateKey,
    lastWonDate: won ? dateKey : stats.lastWonDate,
  };

  saveStats(nextStats, difficulty);
  return nextStats;
}
