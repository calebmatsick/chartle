import type { ClueStatus, Difficulty, GuessEvaluation } from '../types/stock';
import { getMaxGuesses } from './daily';

function statusToEmoji(status: ClueStatus): string {
  if (status === 'correct') return '🟩';
  if (status === 'close') return '🟨';
  return '⬛';
}

export function generateShareText(
  puzzleNumber: number,
  evaluations: GuessEvaluation[],
  status: 'won' | 'lost',
  maxGuesses?: number,
  difficulty: Difficulty = 'standard',
): string {
  const effectiveMax = maxGuesses ?? getMaxGuesses(difficulty);
  const score = status === 'won' ? String(evaluations.length) : 'X';
  const header =
    difficulty === 'hard'
      ? `Chartle #${puzzleNumber} (Hard) ${score}/${effectiveMax} 🔥`
      : `Chartle #${puzzleNumber} ${score}/${effectiveMax} 📈`;

  const rows = evaluations.map((ev) => {
    const cells = [
      ev.sector.status,
      ev.marketCap.status,
      ev.revenue.status,
      ev.employees.status,
      ev.peRatio.status,
      ev.foundedYear.status,
    ];
    return cells.map(statusToEmoji).join('');
  });

  return [header, ...rows].join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    }
  } catch {
    return false;
  }

  return false;
}
