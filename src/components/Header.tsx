import { BarChart3, Flame, HelpCircle, TrendingUp } from 'lucide-react';
import { formatChartDate } from '../lib/format';
import type { Difficulty } from '../types/stock';

interface HeaderProps {
  puzzleNumber: number;
  dateKey: string;
  difficulty: Difficulty;
  onChangeDifficulty: (difficulty: Difficulty) => void;
  onOpenHowToPlay: () => void;
  onOpenStats: () => void;
}

export function Header({
  puzzleNumber,
  dateKey,
  difficulty,
  onChangeDifficulty,
  onOpenHowToPlay,
  onOpenStats,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/8 bg-[#090B10]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 shadow-inner shadow-sky-500/10">
            <TrendingUp className="h-5 w-5 text-sky-400" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
            <h1 className="font-mono text-base font-bold tracking-wider text-white sm:text-xl">
              CHARTLE
            </h1>
            <span className="text-[11px] font-medium text-slate-400 sm:text-xs">
              #{puzzleNumber} · {formatChartDate(dateKey)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Difficulty mode"
            className="flex items-center rounded-xl border border-white/10 bg-white/[0.04] p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeDifficulty('standard')}
              aria-pressed={difficulty === 'standard'}
              title="Standard Mode: well-known companies"
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-sky-400/50 sm:px-3 ${
                difficulty === 'standard'
                  ? 'bg-sky-500/20 text-sky-200 shadow-inner shadow-sky-500/20 ring-1 ring-sky-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => onChangeDifficulty('hard')}
              aria-pressed={difficulty === 'hard'}
              title="Hard Mode: full stock catalog"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-amber-400/50 sm:px-3 ${
                difficulty === 'hard'
                  ? 'bg-amber-500/20 text-amber-200 shadow-inner shadow-amber-500/20 ring-1 ring-amber-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flame className="h-3 w-3" />
              Hard
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            aria-label="How to play"
            title="How to play"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          >
            <HelpCircle className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={onOpenStats}
            aria-label="View statistics"
            title="Statistics"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          >
            <BarChart3 className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
