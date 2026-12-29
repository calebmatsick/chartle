import { ClueCell } from './ClueCell';
import type { GuessEvaluation } from '../types/stock';

interface GuessGridProps {
  evaluations: GuessEvaluation[];
  maxGuesses: number;
}

const COLUMNS = [
  { label: 'Company', hint: '' },
  { label: 'Sector', hint: 'Exact' },
  { label: 'Market Cap', hint: '±25%' },
  { label: 'Revenue', hint: '±25%' },
  { label: 'Employees', hint: '±25%' },
  { label: 'P/E Ratio', hint: '±20% / 5x' },
  { label: 'Founded', hint: '±10 yrs' },
] as const;

export function GuessGrid({ evaluations, maxGuesses }: GuessGridProps) {
  const remainingSlots = Math.max(0, maxGuesses - evaluations.length);

  return (
    <section aria-label="Guess clues grid" className="w-full">
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[740px] space-y-2">
          {/* Column headers */}
          <div className="grid grid-cols-[1.45fr_1.15fr_1fr_1fr_1fr_0.95fr_0.85fr] gap-2 px-1">
            {COLUMNS.map((col) => (
              <div
                key={col.label}
                title={col.hint ? `Close threshold: ${col.hint}` : undefined}
                className="flex flex-col items-center justify-end text-center"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {col.label}
                </span>
                {col.hint && (
                  <span className="text-[10px] font-normal text-slate-500">{col.hint}</span>
                )}
              </div>
            ))}
          </div>

          {/* Submitted guess rows */}
          {evaluations.map((ev) => (
            <div
              key={ev.stock.ticker}
              className="grid grid-cols-[1.45fr_1.15fr_1fr_1fr_1fr_0.95fr_0.85fr] gap-2"
            >
              <div
                title={`${ev.stock.ticker} — ${ev.stock.name}`}
                className={`animate-tile-reveal flex min-h-14 flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-center ${
                  ev.isWin
                    ? 'border-emerald-500/55 bg-emerald-500/18 text-emerald-200'
                    : 'border-white/10 bg-[#141926] text-slate-100'
                }`}
              >
                <span className="font-mono text-xs font-bold tracking-wider sm:text-sm">
                  {ev.stock.ticker}
                </span>
                <span className="mt-0.5 w-full truncate text-[11px] text-slate-400">
                  {ev.stock.name}
                </span>
              </div>

              <ClueCell clue={ev.sector} colIndex={1} mono={false} />
              <ClueCell clue={ev.marketCap} colIndex={2} />
              <ClueCell clue={ev.revenue} colIndex={3} />
              <ClueCell clue={ev.employees} colIndex={4} />
              <ClueCell clue={ev.peRatio} colIndex={5} />
              <ClueCell clue={ev.foundedYear} colIndex={6} />
            </div>
          ))}

          {/* Remaining empty slots */}
          {Array.from({ length: remainingSlots }).map((_, rowIdx) => (
            <div
              key={`empty-${rowIdx}`}
              aria-hidden="true"
              className="grid grid-cols-[1.45fr_1.15fr_1fr_1fr_1fr_0.95fr_0.85fr] gap-2"
            >
              {COLUMNS.map((col) => (
                <div
                  key={col.label}
                  className="h-14 rounded-xl border border-white/5 bg-[#0C1018]/65"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
