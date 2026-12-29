import { describe, expect, it } from 'vitest';
import { evaluateGuess } from '../lib/evaluate';
import { generateShareText } from '../lib/share';
import type { StockMetadata } from '../types/stock';

function makeStock(overrides: Partial<StockMetadata>): StockMetadata {
  return {
    ticker: 'BASE',
    name: 'Base Inc',
    sector: 'Technology',
    subIndustry: 'Software',
    exchange: 'NASDAQ',
    marketCap: 100_000_000_000,
    revenue: 20_000_000_000,
    employees: 50_000,
    peRatio: 25,
    foundedYear: 2000,
    sp500: true,
    popular: true,
    chartId: 'id',
    summary: 'Summary',
    ...overrides,
  };
}

describe('generateShareText', () => {
  it('formats a winning share grid with aligned emojis', () => {
    const target = makeStock({ ticker: 'AAPL' });
    const guess1 = makeStock({
      ticker: 'MSFT',
      sector: 'Technology', // correct -> green
      marketCap: 110_000_000_000, // close -> yellow
      revenue: 5_000_000_000, // miss -> black
      employees: 50_000, // correct -> green
      peRatio: 28, // close -> yellow
      foundedYear: 1975, // miss -> black
    });

    const evals = [evaluateGuess(guess1, target), evaluateGuess(target, target)];
    const share = generateShareText(7, evals, 'won');

    expect(share).toBe('Chartle #7 2/8 📈\n🟩🟨⬛🟩🟨⬛\n🟩🟩🟩🟩🟩🟩');
  });

  it('formats a losing share grid with X/8 header in standard mode', () => {
    const target = makeStock({ ticker: 'AAPL' });
    const miss = makeStock({
      ticker: 'XOM',
      sector: 'Energy',
      marketCap: 400_000_000_000,
      revenue: 300_000_000_000,
      employees: 60_000, // close (60k / 50k = 1.2)
      peRatio: 12,
      foundedYear: 1870,
    });

    const evals = Array.from({ length: 8 }, () => evaluateGuess(miss, target));
    const share = generateShareText(12, evals, 'lost');

    const lines = share.split('\n');
    expect(lines[0]).toBe('Chartle #12 X/8 📈');
    expect(lines).toHaveLength(9);
    expect(lines[1]).toBe('⬛⬛⬛🟨⬛⬛');
  });

  it('includes (Hard) badge in header when difficulty is hard', () => {
    const target = makeStock({ ticker: 'AAPL' });
    const evals = [evaluateGuess(target, target)];
    const share = generateShareText(7, evals, 'won', 6, 'hard');

    expect(share).toBe('Chartle #7 (Hard) 1/6 🔥\n🟩🟩🟩🟩🟩🟩');
  });
});
