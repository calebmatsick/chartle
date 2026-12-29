import type { Difficulty, StockMetadata } from '../types/stock';

export const EPOCH_DATE = '2026-11-22';

export function getMaxGuesses(difficulty: Difficulty): number {
  return difficulty === 'hard' ? 6 : 8;
}

const MS_PER_DAY = 86_400_000;

function parseDateKeyToUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPuzzleNumber(dateKey: string): number {
  const epochMs = parseDateKeyToUtcMs(EPOCH_DATE);
  const currentMs = parseDateKeyToUtcMs(dateKey);
  const diffDays = Math.round((currentMs - epochMs) / MS_PER_DAY);
  return Math.max(1, diffDays + 1);
}

export function getPreviousDateKey(dateKey: string): string {
  const prevMs = parseDateKeyToUtcMs(dateKey) - MS_PER_DAY;
  const prev = new Date(prevMs);
  const year = prev.getUTCFullYear();
  const month = String(prev.getUTCMonth() + 1).padStart(2, '0');
  const day = String(prev.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyStock(
  stocks: StockMetadata[],
  dateKey: string,
  difficulty: Difficulty = 'standard',
): { stock: StockMetadata; puzzleNumber: number } {
  if (stocks.length === 0) {
    throw new Error('Cannot select daily stock from an empty list');
  }

  const pool =
    difficulty === 'standard'
      ? (() => {
          const popular = stocks.filter((s) => s.popular);
          return popular.length > 0 ? popular : stocks;
        })()
      : stocks;

  const puzzleNumber = getPuzzleNumber(dateKey);
  const sorted = [...pool].sort((a, b) =>
    a.ticker < b.ticker ? -1 : a.ticker > b.ticker ? 1 : 0,
  );

  const cycle = Math.floor((puzzleNumber - 1) / sorted.length);
  const indexInCycle = (puzzleNumber - 1) % sorted.length;
  const seedPrefix = difficulty === 'standard' ? 'chartle-standard-v1-' : 'chartle-v1-';
  const rng = mulberry32(hashSeed(`${seedPrefix}${cycle}`));

  // Deterministic Fisher-Yates shuffle for this cycle
  for (let i = sorted.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = sorted[i];
    sorted[i] = sorted[j];
    sorted[j] = tmp;
  }

  return {
    stock: sorted[indexInCycle],
    puzzleNumber,
  };
}

export function getTimeUntilNextPuzzle(now: Date = new Date()): string {
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  const diffSec = Math.max(0, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
  const hours = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const seconds = String(diffSec % 60).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}
