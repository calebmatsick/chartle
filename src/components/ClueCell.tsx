import { ArrowDown, ArrowUp } from 'lucide-react';
import type { ClueResult } from '../types/stock';

interface ClueCellProps {
  clue: ClueResult;
  colIndex: number;
  mono?: boolean;
}

const STATUS_CLASSES = {
  correct: 'bg-emerald-500/18 border-emerald-500/55 text-emerald-300',
  close: 'bg-amber-500/18 border-amber-500/55 text-amber-300',
  miss: 'bg-slate-800/75 border-slate-700/75 text-slate-200',
} as const;

export function ClueCell({ clue, colIndex, mono = true }: ClueCellProps) {
  return (
    <div
      title={clue.tooltip}
      style={{ animationDelay: `${colIndex * 70}ms` }}
      className={`animate-tile-reveal flex min-h-14 flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-colors ${STATUS_CLASSES[clue.status]}`}
    >
      <div className="flex items-center justify-center gap-1">
        <span
          className={`text-xs font-semibold leading-tight sm:text-[13px] ${
            mono ? 'font-mono tabular-nums' : 'font-sans'
          }`}
        >
          {clue.displayValue}
        </span>
        {clue.direction === 'higher' && (
          <ArrowUp
            className="h-3.5 w-3.5 shrink-0 stroke-[2.5]"
            aria-label="Target is higher"
          />
        )}
        {clue.direction === 'lower' && (
          <ArrowDown
            className="h-3.5 w-3.5 shrink-0 stroke-[2.5]"
            aria-label="Target is lower"
          />
        )}
      </div>
    </div>
  );
}
