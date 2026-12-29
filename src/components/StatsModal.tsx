import { Check, Clock, Share2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTimeUntilNextPuzzle } from '../lib/daily';
import { copyToClipboard, generateShareText } from '../lib/share';
import type { Difficulty, GuessEvaluation, StatsState } from '../types/stock';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: StatsState;
  difficulty: Difficulty;
  puzzleNumber: number;
  gameStatus: 'playing' | 'won' | 'lost';
  evaluations: GuessEvaluation[];
  maxGuesses: number;
}

export function StatsModal({
  isOpen,
  onClose,
  stats,
  difficulty,
  puzzleNumber,
  gameStatus,
  evaluations,
  maxGuesses,
}: StatsModalProps) {
  const [countdown, setCountdown] = useState(() => getTimeUntilNextPuzzle());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCountdown(getTimeUntilNextPuzzle());
    const id = window.setInterval(() => {
      setCountdown(getTimeUntilNextPuzzle());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const winPct =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;
  const maxDist = Math.max(1, ...stats.distribution);

  const handleShare = async () => {
    if (gameStatus === 'playing') return;
    const text = generateShareText(puzzleNumber, evaluations, gameStatus, maxGuesses, difficulty);
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-fade-slide-up w-full max-w-md rounded-2xl border border-white/12 bg-[#0F131D] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 id="stats-modal-title" className="text-lg font-bold text-white">
              Statistics
            </h2>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                difficulty === 'hard'
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  : 'border-sky-500/35 bg-sky-500/15 text-sky-300'
              }`}
            >
              {difficulty === 'hard' ? 'Hard Mode' : 'Standard'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statistics"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* KPI cards */}
        <div className="mb-6 grid grid-cols-4 gap-2.5 text-center">
          <div className="rounded-xl border border-white/8 bg-white/[0.03] px-2 py-3">
            <div className="font-mono text-xl font-bold tabular-nums text-white">
              {stats.gamesPlayed}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Played</div>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.03] px-2 py-3">
            <div className="font-mono text-xl font-bold tabular-nums text-white">{winPct}%</div>
            <div className="mt-1 text-[11px] text-slate-400">Win %</div>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.03] px-2 py-3">
            <div className="font-mono text-xl font-bold tabular-nums text-white">
              {stats.currentStreak}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Streak</div>
          </div>
          <div className="rounded-xl border border-white/8 bg-white/[0.03] px-2 py-3">
            <div className="font-mono text-xl font-bold tabular-nums text-white">
              {stats.maxStreak}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Max Streak</div>
          </div>
        </div>

        {/* Guess distribution */}
        <div className="mb-6">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Guess Distribution
          </h3>
          <div className="space-y-2">
            {stats.distribution.map((count, idx) => {
              const guessNum = idx + 1;
              const isTodayWin = gameStatus === 'won' && evaluations.length === guessNum;
              const widthPct = count > 0 ? Math.max(10, Math.round((count / maxDist) * 100)) : 8;

              return (
                <div key={guessNum} className="flex items-center gap-2.5 text-xs">
                  <span className="w-3 font-mono font-semibold text-slate-400">{guessNum}</span>
                  <div className="flex-1">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className={`flex h-6 items-center justify-end rounded-md px-2 font-mono text-xs font-bold tabular-nums transition-all ${
                        isTodayWin
                          ? 'bg-emerald-500 text-slate-950'
                          : count > 0
                            ? 'bg-sky-500/35 text-sky-100'
                            : 'bg-white/8 text-slate-500'
                      }`}
                    >
                      {count}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer countdown & share */}
        <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock className="h-4 w-4 text-slate-400" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Next Chartle
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums text-white">
                {countdown}
              </div>
            </div>
          </div>

          {gameStatus !== 'playing' && (
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
              {copied ? 'Copied!' : 'Share Result'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
