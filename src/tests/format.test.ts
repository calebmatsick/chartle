import { describe, expect, it } from 'vitest';
import {
  formatChangePct,
  formatChartDate,
  formatCurrencyCompact,
  formatEmployees,
  formatMonthLabel,
  formatPE,
  formatPrice,
} from '../lib/format';

describe('format helpers', () => {
  it('formats market cap and revenue compactly in T, B, M', () => {
    expect(formatCurrencyCompact(3_450_000_000_000)).toBe('$3.45T');
    expect(formatCurrencyCompact(185_200_000_000)).toBe('$185.2B');
    expect(formatCurrencyCompact(840_000_000)).toBe('$840M');
  });

  it('formats employee headcount cleanly', () => {
    expect(formatEmployees(1_540_000)).toBe('1.54M');
    expect(formatEmployees(164_000)).toBe('164K');
    expect(formatEmployees(8_450)).toBe('8,450');
  });

  it('formats P/E ratios including null and extreme highs', () => {
    expect(formatPE(null)).toBe('Loss / N/A');
    expect(formatPE(32.44)).toBe('32.4x');
    expect(formatPE(1_250)).toBe('999+x');
  });

  it('formats share prices and percentage changes', () => {
    expect(formatPrice(182.45)).toBe('$182.45');
    expect(formatChangePct(42.34)).toBe('+42.3%');
    expect(formatChangePct(-12.82)).toBe('-12.8%');
    expect(formatChangePct(-0.01)).toBe('0.0%');
  });

  it('formats ISO dates without timezone shifts', () => {
    expect(formatChartDate('2026-11-22')).toBe('Nov 22, 2026');
    expect(formatMonthLabel('2026-01-05')).toBe("Jan '26");
  });
});
