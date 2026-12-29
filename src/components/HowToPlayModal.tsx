import { ArrowDown, ArrowUp, Calendar, EyeOff, X } from 'lucide-react';
import { useEffect } from 'react';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function HowToPlayModal({ isOpen, onClose }: HowToPlayModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="howto-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-fade-slide-up max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/12 bg-[#0F131D] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="howto-modal-title" className="text-lg font-bold text-white">
            How to Play Chartle
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-slate-300">
          <p>
            Identify the mystery company from its <strong className="text-white">1-year stock chart</strong>. Each day
            features a new stock — use your guesses to narrow it down by sector, financials, and company history.
          </p>

          <div className="space-y-2 rounded-xl border border-white/8 bg-white/[0.03] p-3.5 text-xs text-slate-300">
            <div className="font-medium text-white">Difficulty Modes</div>
            <p>
              <strong className="text-sky-300">Standard</strong> gives you <strong className="text-white">8 guesses</strong>{' '}
              and features well-known, household-name companies as the daily answer.{' '}
              <strong className="text-amber-300">Hard</strong> gives you <strong className="text-white">6 guesses</strong>{' '}
              and expands the daily pool to include hundreds of lesser-known stocks. You can guess any company in the
              search bar in either mode, and each mode tracks its own board and streak.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-white/8 bg-white/[0.03] p-3.5 text-xs text-slate-300">
            <div className="flex items-center gap-2 font-medium text-white">
              <EyeOff className="h-4 w-4 text-sky-400" />
              Chart Clues
            </div>
            <p>
              Y-axis share prices stay hidden until the game ends so you rely on chart shape and company fundamentals.
              Use the{' '}
              <span className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[11px] font-medium text-slate-200">
                <Calendar className="h-3 w-3" /> Dates
              </span>{' '}
              toggle anytime if you want month markers on the X-axis.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Color Guide
            </h3>

            <div className="flex items-center gap-3">
              <span className="w-20 shrink-0 rounded-lg border border-emerald-500/55 bg-emerald-500/18 py-1.5 text-center font-mono text-xs font-semibold text-emerald-300">
                Exact
              </span>
              <span className="text-xs text-slate-300">
                Exact match for Sector or identical value.
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-20 shrink-0 rounded-lg border border-amber-500/55 bg-amber-500/18 py-1.5 text-center font-mono text-xs font-semibold text-amber-300">
                Close
              </span>
              <span className="text-xs text-slate-300">
                Within <strong className="text-white">±25%</strong> for Market Cap, Revenue, &amp; Employees;{' '}
                <strong className="text-white">±20% or ±5x</strong> for P/E Ratio;{' '}
                <strong className="text-white">±10 yrs</strong> for Founded Year.
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-20 shrink-0 rounded-lg border border-slate-700/75 bg-slate-800/75 py-1.5 text-center font-mono text-xs font-semibold text-slate-200">
                Miss
              </span>
              <span className="text-xs text-slate-300">
                Further away or different sector.
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Direction Arrows &amp; P/E
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-white/5 text-sky-300">
                <ArrowUp className="h-3.5 w-3.5" />
              </span>
              <span>Target stock is <strong>higher</strong> (or founded later / newer) than your guess.</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-white/5 text-sky-300">
                <ArrowDown className="h-3.5 w-3.5" />
              </span>
              <span>Target stock is <strong>lower</strong> (or founded earlier / older) than your guess.</span>
            </div>
            <p className="pt-1 text-xs text-slate-400">
              Companies without positive trailing earnings display <span className="font-mono text-slate-200">Loss / N/A</span> for P/E Ratio.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
