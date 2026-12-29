import type { ClueResult, GuessEvaluation, StockMetadata } from '../types/stock';
import { formatCurrencyCompact, formatEmployees, formatPE } from './format';

function evaluateMultiplicativeMetric(
  label: string,
  guessValue: number,
  targetValue: number,
  formatter: (val: number) => string,
): ClueResult {
  const displayValue = formatter(guessValue);
  const targetFormatted = formatter(targetValue);

  if (guessValue === targetValue || displayValue === targetFormatted) {
    return {
      status: 'correct',
      direction: 'equal',
      displayValue,
      tooltip: `${label} matches (${displayValue})`,
    };
  }

  const ratio = Math.max(guessValue, targetValue) / Math.min(guessValue, targetValue);
  const isClose = ratio <= 1.25;
  const direction = targetValue > guessValue ? 'higher' : 'lower';
  const closeHint = isClose ? ' (within 25%)' : '';

  return {
    status: isClose ? 'close' : 'miss',
    direction,
    displayValue,
    tooltip: `Target has ${direction} ${label} than ${displayValue}${closeHint}`,
  };
}

function evaluateSector(guessSector: string, targetSector: string): ClueResult {
  if (guessSector === targetSector) {
    return {
      status: 'correct',
      direction: 'equal',
      displayValue: guessSector,
      tooltip: `Exact sector match (${guessSector})`,
    };
  }

  return {
    status: 'miss',
    direction: 'none',
    displayValue: guessSector,
    tooltip: `Target is in a different sector than ${guessSector}`,
  };
}

function evaluatePE(guessPE: number | null, targetPE: number | null): ClueResult {
  const displayValue = formatPE(guessPE);

  if (guessPE === null && targetPE === null) {
    return {
      status: 'correct',
      direction: 'equal',
      displayValue,
      tooltip: 'Both companies have no positive P/E',
    };
  }

  if (guessPE === null && targetPE !== null) {
    return {
      status: 'miss',
      direction: 'higher',
      displayValue,
      tooltip: 'Target has a positive P/E ratio',
    };
  }

  if (guessPE !== null && targetPE === null) {
    return {
      status: 'miss',
      direction: 'lower',
      displayValue,
      tooltip: 'Target has no positive P/E (unprofitable / N/A)',
    };
  }

  const g = Math.round((guessPE as number) * 10) / 10;
  const t = Math.round((targetPE as number) * 10) / 10;

  if (g === t || displayValue === formatPE(targetPE)) {
    return {
      status: 'correct',
      direction: 'equal',
      displayValue,
      tooltip: `P/E Ratio matches (${displayValue})`,
    };
  }

  const absDiff = Math.abs(t - g);
  const ratio = Math.max(g, t) / Math.min(g, t);
  const isClose = absDiff <= 5 || ratio <= 1.2;
  const direction = t > g ? 'higher' : 'lower';
  const closeHint = isClose ? ' (close)' : '';

  return {
    status: isClose ? 'close' : 'miss',
    direction,
    displayValue,
    tooltip: `Target has ${direction} P/E Ratio than ${displayValue}${closeHint}`,
  };
}

function evaluateFoundedYear(guessYear: number, targetYear: number): ClueResult {
  const displayValue = String(guessYear);

  if (guessYear === targetYear) {
    return {
      status: 'correct',
      direction: 'equal',
      displayValue,
      tooltip: `Founded year matches (${displayValue})`,
    };
  }

  const diff = Math.abs(targetYear - guessYear);
  const isClose = diff <= 10;
  const direction = targetYear > guessYear ? 'higher' : 'lower';
  const wording = direction === 'higher' ? 'later (newer)' : 'earlier (older)';
  const closeHint = isClose ? ' (within 10 yrs)' : '';

  return {
    status: isClose ? 'close' : 'miss',
    direction,
    displayValue,
    tooltip: `Target was founded ${wording} than ${displayValue}${closeHint}`,
  };
}

export function evaluateGuess(guess: StockMetadata, target: StockMetadata): GuessEvaluation {
  const isWin = guess.ticker === target.ticker;

  if (isWin) {
    return {
      stock: guess,
      isWin: true,
      sector: {
        status: 'correct',
        direction: 'equal',
        displayValue: guess.sector,
        tooltip: `Exact match (${guess.sector})`,
      },
      marketCap: {
        status: 'correct',
        direction: 'equal',
        displayValue: formatCurrencyCompact(guess.marketCap),
        tooltip: `Exact match (${formatCurrencyCompact(guess.marketCap)})`,
      },
      revenue: {
        status: 'correct',
        direction: 'equal',
        displayValue: formatCurrencyCompact(guess.revenue),
        tooltip: `Exact match (${formatCurrencyCompact(guess.revenue)})`,
      },
      employees: {
        status: 'correct',
        direction: 'equal',
        displayValue: formatEmployees(guess.employees),
        tooltip: `Exact match (${formatEmployees(guess.employees)})`,
      },
      peRatio: {
        status: 'correct',
        direction: 'equal',
        displayValue: formatPE(guess.peRatio),
        tooltip: `Exact match (${formatPE(guess.peRatio)})`,
      },
      foundedYear: {
        status: 'correct',
        direction: 'equal',
        displayValue: String(guess.foundedYear),
        tooltip: `Exact match (${guess.foundedYear})`,
      },
    };
  }

  return {
    stock: guess,
    isWin: false,
    sector: evaluateSector(guess.sector, target.sector),
    marketCap: evaluateMultiplicativeMetric(
      'Market Cap',
      guess.marketCap,
      target.marketCap,
      formatCurrencyCompact,
    ),
    revenue: evaluateMultiplicativeMetric(
      'Revenue',
      guess.revenue,
      target.revenue,
      formatCurrencyCompact,
    ),
    employees: evaluateMultiplicativeMetric(
      'Employees',
      guess.employees,
      target.employees,
      formatEmployees,
    ),
    peRatio: evaluatePE(guess.peRatio, target.peRatio),
    foundedYear: evaluateFoundedYear(guess.foundedYear, target.foundedYear),
  };
}
