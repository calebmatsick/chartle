import { describe, expect, it } from 'vitest';
import { evaluateGuess } from '../lib/evaluate';
import type { StockMetadata } from '../types/stock';

function makeStock(overrides: Partial<StockMetadata> = {}): StockMetadata {
  return {
    ticker: 'TEST',
    name: 'Test Corp',
    sector: 'Technology',
    subIndustry: 'Software',
    exchange: 'NASDAQ',
    marketCap: 100_000_000_000,
    revenue: 20_000_000_000,
    employees: 50_000,
    peRatio: 25.0,
    foundedYear: 2000,
    sp500: true,
    popular: true,
    chartId: 'abc1234567',
    summary: 'A test company.',
    ...overrides,
  };
}

describe('evaluateGuess', () => {
  it('marks all fields correct and equal on an exact ticker win', () => {
    const target = makeStock({ ticker: 'NVDA', peRatio: null });
    const result = evaluateGuess(target, target);

    expect(result.isWin).toBe(true);
    expect(result.sector.status).toBe('correct');
    expect(result.marketCap.status).toBe('correct');
    expect(result.revenue.status).toBe('correct');
    expect(result.employees.status).toBe('correct');
    expect(result.peRatio.status).toBe('correct');
    expect(result.foundedYear.status).toBe('correct');
    expect(result.peRatio.displayValue).toBe('Loss / N/A');
  });

  it('evaluates sector match and miss properly', () => {
    const target = makeStock({ ticker: 'AAPL', sector: 'Technology' });
    const sameSector = makeStock({ ticker: 'MSFT', sector: 'Technology' });
    const diffSector = makeStock({ ticker: 'JPM', sector: 'Financials' });

    expect(evaluateGuess(sameSector, target).sector).toMatchObject({
      status: 'correct',
      direction: 'equal',
    });
    expect(evaluateGuess(diffSector, target).sector).toMatchObject({
      status: 'miss',
      direction: 'none',
    });
  });

  it('evaluates multiplicative close/miss/higher/lower boundaries for cap, revenue, and employees', () => {
    const target = makeStock({
      ticker: 'TGT',
      marketCap: 125_000_000_000,
      revenue: 10_000_000_000,
      employees: 40_000,
    });
    const guess = makeStock({
      ticker: 'GUE',
      marketCap: 100_000_000_000, // 1.25x -> close, higher
      revenue: 12_600_000_000, // 1.26x -> miss, lower
      employees: 50_000, // 1.25x -> close, lower
    });

    const ev = evaluateGuess(guess, target);
    expect(ev.marketCap).toMatchObject({ status: 'close', direction: 'higher' });
    expect(ev.revenue).toMatchObject({ status: 'miss', direction: 'lower' });
    expect(ev.employees).toMatchObject({ status: 'close', direction: 'lower' });
  });

  it('treats identical formatted values as correct for multiplicative metrics', () => {
    const target = makeStock({ ticker: 'TGT', marketCap: 185_240_000_000 });
    const guess = makeStock({ ticker: 'GUE', marketCap: 185_210_000_000 });

    expect(evaluateGuess(guess, target).marketCap).toMatchObject({
      status: 'correct',
      direction: 'equal',
      displayValue: '$185.2B',
    });
  });

  it('handles full P/E ratio matrix including null cases and close thresholds', () => {
    const nullTarget = makeStock({ ticker: 'T_NULL', peRatio: null });
    const nullGuess = makeStock({ ticker: 'G_NULL', peRatio: null });
    const posTarget = makeStock({ ticker: 'T_POS', peRatio: 15.0 });
    const posGuess = makeStock({ ticker: 'G_POS', peRatio: 10.0 });

    // Both null
    expect(evaluateGuess(nullGuess, nullTarget).peRatio).toMatchObject({
      status: 'correct',
      direction: 'equal',
    });

    // Guess null vs positive target
    expect(evaluateGuess(nullGuess, posTarget).peRatio).toMatchObject({
      status: 'miss',
      direction: 'higher',
    });

    // Positive guess vs null target
    expect(evaluateGuess(posGuess, nullTarget).peRatio).toMatchObject({
      status: 'miss',
      direction: 'lower',
    });

    // Within 5x absolute difference (10 vs 15) -> close even though 1.5x ratio
    expect(evaluateGuess(posGuess, posTarget).peRatio).toMatchObject({
      status: 'close',
      direction: 'higher',
    });

    // Within 20% ratio (50 vs 60) -> close even though diff is 10
    expect(
      evaluateGuess(
        makeStock({ ticker: 'G50', peRatio: 50 }),
        makeStock({ ticker: 'T60', peRatio: 60 }),
      ).peRatio,
    ).toMatchObject({
      status: 'close',
      direction: 'higher',
    });

    // Miss outside both (10 vs 20)
    expect(
      evaluateGuess(
        makeStock({ ticker: 'G10', peRatio: 10 }),
        makeStock({ ticker: 'T20', peRatio: 20 }),
      ).peRatio,
    ).toMatchObject({
      status: 'miss',
      direction: 'higher',
    });
  });

  it('evaluates founded year exact, +/- 10 close, and > 10 miss', () => {
    const target = makeStock({ ticker: 'TGT', foundedYear: 1995 });

    expect(
      evaluateGuess(makeStock({ ticker: 'G1', foundedYear: 1995 }), target).foundedYear,
    ).toMatchObject({ status: 'correct', direction: 'equal' });

    expect(
      evaluateGuess(makeStock({ ticker: 'G2', foundedYear: 1985 }), target).foundedYear,
    ).toMatchObject({ status: 'close', direction: 'higher' });

    expect(
      evaluateGuess(makeStock({ ticker: 'G3', foundedYear: 2005 }), target).foundedYear,
    ).toMatchObject({ status: 'close', direction: 'lower' });

    expect(
      evaluateGuess(makeStock({ ticker: 'G4', foundedYear: 1984 }), target).foundedYear,
    ).toMatchObject({ status: 'miss', direction: 'higher' });
  });
});
