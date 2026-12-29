import { describe, expect, it } from 'vitest';
import {
  EPOCH_DATE,
  getDailyStock,
  getMaxGuesses,
  getPreviousDateKey,
  getPuzzleNumber,
} from '../lib/daily';
import type { StockMetadata } from '../types/stock';

function makeStockList(count: number, popularCutoff = count): StockMetadata[] {
  return Array.from({ length: count }, (_, idx) => ({
    ticker: `STK${String(idx).padStart(3, '0')}`,
    name: `Stock ${idx}`,
    sector: 'Technology',
    subIndustry: 'Software',
    exchange: 'NASDAQ',
    marketCap: 10_000_000_000 + idx * 1_000_000,
    revenue: 2_000_000_000,
    employees: 5_000,
    peRatio: 20,
    foundedYear: 2000,
    sp500: true,
    popular: idx < popularCutoff,
    chartId: `id${idx}`,
    summary: 'Summary',
  }));
}

function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate(),
  ).padStart(2, '0')}`;
}

describe('daily stock selection', () => {
  it('returns 8 max guesses for standard and 6 for hard', () => {
    expect(getMaxGuesses('standard')).toBe(8);
    expect(getMaxGuesses('hard')).toBe(6);
  });

  it('increments puzzle number daily from EPOCH_DATE', () => {
    expect(getPuzzleNumber(EPOCH_DATE)).toBe(1);
    expect(getPuzzleNumber(addDays(EPOCH_DATE, 1))).toBe(2);
    expect(getPuzzleNumber(addDays(EPOCH_DATE, 10))).toBe(11);
    expect(getPuzzleNumber(addDays(EPOCH_DATE, -5))).toBe(1);
  });

  it('computes previous calendar date key cleanly', () => {
    expect(getPreviousDateKey('2026-03-01')).toBe('2026-02-28');
    expect(getPreviousDateKey('2024-03-01')).toBe('2024-02-29');
    expect(getPreviousDateKey('2026-01-01')).toBe('2025-12-31');
  });

  it('returns the exact same stock for the same date regardless of input order', () => {
    const stocks = makeStockList(40);
    const reversed = [...stocks].reverse();

    const a = getDailyStock(stocks, '2026-11-25', 'standard');
    const b = getDailyStock(reversed, '2026-11-25', 'standard');

    expect(a.stock.ticker).toBe(b.stock.ticker);
    expect(a.puzzleNumber).toBe(4);
  });

  it('cycles through every stock without repeats over one full cycle in hard mode', () => {
    const count = 30;
    const stocks = makeStockList(count, 15);
    const seen = new Set<string>();

    for (let i = 0; i < count; i += 1) {
      const dateKey = addDays(EPOCH_DATE, i);
      const { stock, puzzleNumber } = getDailyStock(stocks, dateKey, 'hard');
      expect(puzzleNumber).toBe(i + 1);
      seen.add(stock.ticker);
    }

    expect(seen.size).toBe(count);
  });

  it('restricts standard mode to popular stocks while keeping standard and hard independent', () => {
    const stocks = makeStockList(40, 12);
    const standardSeen = new Set<string>();
    const hardSeen = new Set<string>();

    for (let i = 0; i < 12; i += 1) {
      const dateKey = addDays(EPOCH_DATE, i);
      const std = getDailyStock(stocks, dateKey, 'standard');
      const hrd = getDailyStock(stocks, dateKey, 'hard');
      expect(std.stock.popular).toBe(true);
      standardSeen.add(std.stock.ticker);
      hardSeen.add(hrd.stock.ticker);
    }

    expect(standardSeen.size).toBe(12);
    // Hard mode should select from outside the 12 popular stocks over 40 days
    let sawNonPopularInHard = false;
    for (let i = 0; i < 40; i += 1) {
      const dateKey = addDays(EPOCH_DATE, i);
      if (!getDailyStock(stocks, dateKey, 'hard').stock.popular) {
        sawNonPopularInHard = true;
        break;
      }
    }
    expect(sawNonPopularInHard).toBe(true);
  });
});
