import { Check, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { StockMetadata } from '../types/stock';

interface GuessInputProps {
  stocks: StockMetadata[];
  guessedTickers: Set<string>;
  guessNumber: number;
  maxGuesses: number;
  onSubmitGuess: (stock: StockMetadata) => void;
}

function rankStockMatch(stock: StockMetadata, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 999;
  const ticker = stock.ticker.toLowerCase();
  const name = stock.name.toLowerCase();

  if (ticker === q) return 0;
  if (ticker.startsWith(q)) return 1;

  const words = name.split(/[\s.&/-]+/);
  if (words.some((w) => w.startsWith(q))) return 2;

  if (ticker.includes(q)) return 3;
  if (name.includes(q)) return 4;
  return 999;
}

export function GuessInput({
  stocks,
  guessedTickers,
  guessNumber,
  maxGuesses,
  onSubmitGuess,
}: GuessInputProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const matches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return [];
    }
    return stocks
      .map((stock) => ({ stock, rank: rankStockMatch(stock, trimmed) }))
      .filter((item) => item.rank < 999)
      .sort((a, b) => {
        if (a.rank !== b.rank) return a.rank - b.rank;
        return a.stock.ticker.localeCompare(b.stock.ticker);
      })
      .slice(0, 8)
      .map((item) => item.stock);
  }, [stocks, query]);

  useEffect(() => {
    const firstUnguessed = matches.findIndex((s) => !guessedTickers.has(s.ticker));
    setActiveIndex(firstUnguessed >= 0 ? firstUnguessed : 0);
  }, [matches, guessedTickers]);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const submitStock = (stock: StockMetadata) => {
    if (guessedTickers.has(stock.ticker)) return;
    onSubmitGuess(stock);
    setQuery('');
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (matches.length > 0) {
        setActiveIndex((prev) => (prev + 1) % matches.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (matches.length > 0) {
        setActiveIndex((prev) => (prev - 1 + matches.length) % matches.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (matches.length === 0) return;
      const chosen = matches[activeIndex] ?? matches[0];
      if (chosen && !guessedTickers.has(chosen.ticker)) {
        submitStock(chosen);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown = isOpen && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative z-20">
      <div className="flex items-center gap-3 rounded-xl border border-white/12 bg-[#0F131D] px-3.5 py-2.5 shadow-lg shadow-black/30 transition focus-within:border-sky-400/60 focus-within:ring-2 focus-within:ring-sky-400/20">
        <Search className="h-4.5 w-4.5 shrink-0 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search ticker or company name (e.g. AAPL, Spotify, NVDA)..."
          aria-label="Guess a company by ticker or name"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          role="combobox"
          className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none sm:text-base"
        />

        <div className="flex shrink-0 items-center gap-2">
          <kbd className="hidden rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[11px] text-slate-400 sm:inline-block">
            /
          </kbd>
          <span className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-300">
            Guess {guessNumber} / {maxGuesses}
          </span>
        </div>
      </div>

      {showDropdown && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 mt-2 max-h-72 overflow-y-auto rounded-xl border border-white/12 bg-[#121723]/98 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-lg"
        >
          {matches.length === 0 ? (
            <li className="px-3 py-3 text-center text-sm text-slate-400">
              No matching companies found for &ldquo;{query.trim()}&rdquo;
            </li>
          ) : (
            matches.map((stock, idx) => {
              const alreadyGuessed = guessedTickers.has(stock.ticker);
              const isHighlighted = idx === activeIndex;

              return (
                <li
                  key={stock.ticker}
                  role="option"
                  aria-selected={isHighlighted}
                  aria-disabled={alreadyGuessed}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    // Prevent input blur before selection completes
                    e.preventDefault();
                    if (!alreadyGuessed) {
                      submitStock(stock);
                    }
                  }}
                  className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                    alreadyGuessed
                      ? 'cursor-not-allowed opacity-50'
                      : isHighlighted
                        ? 'cursor-pointer bg-sky-500/15 text-white'
                        : 'cursor-pointer text-slate-200 hover:bg-white/5'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-16 shrink-0 rounded border border-white/10 bg-white/5 px-2 py-0.5 text-center font-mono text-xs font-bold tracking-wide text-sky-300">
                      {stock.ticker}
                    </span>
                    <span className="truncate font-medium">{stock.name}</span>
                  </div>

                  {alreadyGuessed && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-400">
                      <Check className="h-3 w-3" />
                      Guessed
                    </span>
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
