import { AlertCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GuessGrid } from './components/GuessGrid';
import { GuessInput } from './components/GuessInput';
import { Header } from './components/Header';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PostGamePanel } from './components/PostGamePanel';
import { StatsModal } from './components/StatsModal';
import { StockChart } from './components/StockChart';
import { getDailyStock, getLocalDateKey, getMaxGuesses } from './lib/daily';
import { evaluateGuess } from './lib/evaluate';
import {
  loadDailyState,
  loadDifficulty,
  loadStats,
  recordGameCompletion,
  saveDailyState,
  saveDifficulty,
} from './lib/storage';
import type {
  ChartData,
  DailyGameState,
  Difficulty,
  StatsState,
  StockMetadata,
} from './types/stock';

export function App() {
  const [dateKey] = useState(() => getLocalDateKey());
  const [difficulty, setDifficulty] = useState<Difficulty>(() => loadDifficulty());
  const maxGuesses = getMaxGuesses(difficulty);
  const [stocks, setStocks] = useState<StockMetadata[]>([]);
  const [targetStock, setTargetStock] = useState<StockMetadata | null>(null);
  const [puzzleNumber, setPuzzleNumber] = useState<number>(1);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [gameState, setGameState] = useState<DailyGameState | null>(null);
  const [stats, setStats] = useState<StatsState>(() => loadStats(loadDifficulty()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showDates, setShowDates] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);

  const chartCacheRef = useRef<Map<string, ChartData>>(new Map());

  const loadStocks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const stocksRes = await fetch(`${import.meta.env.BASE_URL}data/stocks.json`);
      if (!stocksRes.ok) {
        throw new Error(`Failed to load stock universe (${stocksRes.status})`);
      }
      const stockList = (await stocksRes.json()) as StockMetadata[];
      if (!Array.isArray(stockList) || stockList.length === 0) {
        throw new Error('Stock dataset is empty');
      }
      setStocks(stockList);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load stock universe';
      setError(message);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStocks();
  }, [loadStocks]);

  useEffect(() => {
    if (stocks.length === 0) return;
    let cancelled = false;

    const activateModePuzzle = async () => {
      setError(null);
      try {
        const { stock: dailyTarget, puzzleNumber: dailyNum } = getDailyStock(
          stocks,
          dateKey,
          difficulty,
        );

        let dailyChart = chartCacheRef.current.get(dailyTarget.chartId);
        if (!dailyChart) {
          const chartRes = await fetch(
            `${import.meta.env.BASE_URL}data/charts/${dailyTarget.chartId}.json`,
          );
          if (!chartRes.ok) {
            throw new Error(`Failed to load daily chart (${chartRes.status})`);
          }
          dailyChart = (await chartRes.json()) as ChartData;
          chartCacheRef.current.set(dailyTarget.chartId, dailyChart);
        }

        if (cancelled) return;

        const tickerSet = new Set(stocks.map((s) => s.ticker));
        const saved = loadDailyState(dateKey, difficulty);

        let initialState: DailyGameState;
        if (
          saved &&
          saved.targetTicker === dailyTarget.ticker &&
          saved.guesses.every((g) => tickerSet.has(g))
        ) {
          initialState = saved;
        } else {
          initialState = {
            dateKey,
            puzzleNumber: dailyNum,
            difficulty,
            targetTicker: dailyTarget.ticker,
            guesses: [],
            status: 'playing',
          };
          saveDailyState(initialState);
        }

        setTargetStock(dailyTarget);
        setPuzzleNumber(dailyNum);
        setChartData(dailyChart);
        setGameState(initialState);
        setStats(loadStats(difficulty));
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Unable to load daily puzzle';
        setError(message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void activateModePuzzle();
    return () => {
      cancelled = true;
    };
  }, [stocks, dateKey, difficulty]);

  const handleChangeDifficulty = (nextDifficulty: Difficulty) => {
    if (nextDifficulty === difficulty) return;
    setDifficulty(nextDifficulty);
    saveDifficulty(nextDifficulty);
  };

  const stockByTicker = useMemo(() => {
    const map = new Map<string, StockMetadata>();
    for (const s of stocks) {
      map.set(s.ticker, s);
    }
    return map;
  }, [stocks]);

  const evaluations = useMemo(() => {
    if (!targetStock || !gameState) return [];
    return gameState.guesses
      .map((ticker) => stockByTicker.get(ticker))
      .filter((s): s is StockMetadata => Boolean(s))
      .map((guessStock) => evaluateGuess(guessStock, targetStock));
  }, [gameState, stockByTicker, targetStock]);

  const guessedTickers = useMemo(
    () => new Set(gameState?.guesses ?? []),
    [gameState],
  );

  const handleSubmitGuess = (guessStock: StockMetadata) => {
    if (!gameState || !targetStock || gameState.status !== 'playing') return;
    if (guessedTickers.has(guessStock.ticker)) return;

    const nextGuesses = [...gameState.guesses, guessStock.ticker];
    const isWin = guessStock.ticker === targetStock.ticker;
    const isLoss = !isWin && nextGuesses.length >= maxGuesses;
    const nextStatus: DailyGameState['status'] = isWin
      ? 'won'
      : isLoss
        ? 'lost'
        : 'playing';

    const nextState: DailyGameState = {
      ...gameState,
      guesses: nextGuesses,
      status: nextStatus,
    };

    setGameState(nextState);
    saveDailyState(nextState);

    if (nextStatus === 'won' || nextStatus === 'lost') {
      const updatedStats = recordGameCompletion(
        stats,
        dateKey,
        nextStatus === 'won',
        nextGuesses.length,
        difficulty,
      );
      setStats(updatedStats);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        puzzleNumber={puzzleNumber}
        dateKey={dateKey}
        difficulty={difficulty}
        onChangeDifficulty={handleChangeDifficulty}
        onOpenHowToPlay={() => setIsHowToPlayOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
        {loading && (
          <div className="space-y-5">
            <div className="h-80 animate-pulse rounded-2xl border border-white/10 bg-[#0F131D]" />
            <div className="h-12 animate-pulse rounded-xl border border-white/10 bg-[#0F131D]" />
            <div className="h-72 animate-pulse rounded-2xl border border-white/10 bg-[#0F131D]" />
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-rose-500/30 bg-[#0F131D] p-10 text-center">
            <AlertCircle className="h-10 w-10 text-rose-400" />
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-white">Could not load today&apos;s puzzle</h2>
              <p className="text-sm text-slate-400">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadStocks()}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        )}

        {!loading && !error && targetStock && chartData && gameState && (
          <>
            <StockChart
              chart={chartData}
              stock={targetStock}
              difficulty={difficulty}
              revealed={gameState.status !== 'playing'}
              showDates={showDates}
              onToggleDates={() => setShowDates((prev) => !prev)}
            />

            {gameState.status === 'playing' ? (
              <GuessInput
                stocks={stocks}
                guessedTickers={guessedTickers}
                guessNumber={gameState.guesses.length + 1}
                maxGuesses={maxGuesses}
                onSubmitGuess={handleSubmitGuess}
              />
            ) : (
              <PostGamePanel
                status={gameState.status}
                target={targetStock}
                difficulty={difficulty}
                guessCount={gameState.guesses.length}
                maxGuesses={maxGuesses}
                puzzleNumber={puzzleNumber}
                evaluations={evaluations}
                onOpenStats={() => setIsStatsOpen(true)}
              />
            )}

            <GuessGrid evaluations={evaluations} maxGuesses={maxGuesses} />
          </>
        )}
      </main>

      <footer className="border-t border-white/6 px-4 py-4 text-center text-xs text-slate-500">
        Chartle · Created by Caleb
      </footer>

      <HowToPlayModal
        isOpen={isHowToPlayOpen}
        onClose={() => setIsHowToPlayOpen(false)}
      />

      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        stats={stats}
        difficulty={difficulty}
        puzzleNumber={puzzleNumber}
        gameStatus={gameState?.status ?? 'playing'}
        evaluations={evaluations}
        maxGuesses={maxGuesses}
      />
    </div>
  );
}

export default App;
