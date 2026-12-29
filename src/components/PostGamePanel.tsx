import {
  BarChart3,
  Check,
  Clock,
  ExternalLink,
  Share2,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTimeUntilNextPuzzle } from '../lib/daily';
import { formatCurrencyCompact, formatEmployees, formatPE } from '../lib/format';
import { copyToClipboard, generateShareText } from '../lib/share';
import type { Difficulty, GuessEvaluation, StockMetadata } from '../types/stock';

interface PostGamePanelProps {
  status: 'won' | 'lost';
  target: StockMetadata;
  difficulty: Difficulty;
  guessCount: number;
  maxGuesses: number;
  puzzleNumber: number;
  evaluations: GuessEvaluation[];
  onOpenStats: () => void;
}

export function PostGamePanel({
  status,
  target,
  difficulty,
  guessCount,
  maxGuesses,
  puzzleNumber,
  evaluations,
  onOpenStats,
}: PostGamePanelProps) {
  const [countdown, setCountdown] = useState(() => getTimeUntilNextPuzzle());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getTimeUntilNextPuzzle());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const handleShare = async () => {
    const text = generateShareText(puzzleNumber, evaluations, status, maxGuesses, difficulty);
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const isWin = status === 'won';
  const yahooUrl = `https://finance.yahoo.com/quote/${encodeURIComponent(
    target.ticker.replace('.', '-'),
  )}`;

  return (
    <section
      aria-label="Puzzle result"
      className={`animate-fade-slide-up rounded-2xl border p-5 shadow-xl ${
        isWin
          ? 'border-emerald-500/35 bg-gradient-to-br from-emerald-500/10 via-[#0F131D] to-[#0F131D]'
          : 'border-rose-500/30 bg-gradient-to-br from-rose-500/10 via-[#0F131D] to-[#0F131D]'
      }`}
    >
      {/* Top block: Status, company header, summary, and Yahoo Finance link */}
      <div className="space-y-2.5">
        <div>
          {isWin ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Trophy className="h-3.5 w-3.5" />
              Solved in {guessCount}/{maxGuesses}!
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
              <XCircle className="h-3.5 w-3.5" />
              Out of guesses — Today&apos;s stock was {target.ticker}
            </span>
          )}
        </div>

        <div>
          <h2 className="text-lg font-bold text-white sm:text-xl">
            <span className="font-mono text-sky-300">{target.ticker}</span> · {target.name}
          </h2>
          <p className="text-xs font-medium text-slate-400">
            {target.exchange} · {target.sector}
            {target.subIndustry ? ` · ${target.subIndustry}` : ''}
          </p>
        </div>

        <p className="text-sm leading-relaxed text-slate-300">
          {target.summary ? `${target.summary} ` : null}
          <a
            href={yahooUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-sky-400 transition hover:text-sky-300"
          >
            Yahoo Finance
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </p>
      </div>

      {/* Middle: Quick-reference metrics strip */}
      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/8 pt-4 sm:grid-cols-5">
        <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Market Cap
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-white">
            {formatCurrencyCompact(target.marketCap)}
          </div>
        </div>
        <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Revenue
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-white">
            {formatCurrencyCompact(target.revenue)}
          </div>
        </div>
        <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Employees
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-white">
            {formatEmployees(target.employees)}
          </div>
        </div>
        <div className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            P/E Ratio
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-white">
            {formatPE(target.peRatio)}
          </div>
        </div>
        <div className="col-span-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 sm:col-span-1">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Founded
          </div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-white">
            {target.foundedYear}
          </div>
        </div>
      </div>

      {/* Bottom action bar: Countdown on left, View Stats + Share Result on right */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
        <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          Next Chartle in{' '}
          <span className="font-mono font-semibold tabular-nums text-slate-200">
            {countdown}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenStats}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-white/25 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          >
            <BarChart3 className="h-4 w-4" />
            View Stats
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/60"
          >
            {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Share Result'}
          </button>
        </div>
      </div>
    </section>
  );
}
