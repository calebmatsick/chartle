import { Calendar, EyeOff, Flame } from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import { formatChangePct, formatChartDate, formatMonthLabel, formatPrice } from '../lib/format';
import type { ChartData, Difficulty, StockMetadata } from '../types/stock';

interface StockChartProps {
  chart: ChartData;
  stock: StockMetadata;
  difficulty: Difficulty;
  revealed: boolean;
  showDates: boolean;
  onToggleDates: () => void;
}

const SVG_WIDTH = 800;
const SVG_HEIGHT = 280;

function formatAxisPrice(price: number): string {
  if (price >= 1000) {
    return `$${Math.round(price).toLocaleString('en-US')}`;
  }
  return `$${price.toFixed(2)}`;
}

export function StockChart({
  chart,
  stock,
  difficulty,
  revealed,
  showDates,
  onToggleDates,
}: StockChartProps) {
  const rawId = useId();
  const gradientId = `chart-area-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const datesVisible = showDates || revealed;
  const padLeft = 14;
  const padTop = 18;
  const padRight = revealed ? 68 : 14;
  const padBottom = datesVisible ? 30 : 14;
  const plotWidth = SVG_WIDTH - padLeft - padRight;
  const plotHeight = SVG_HEIGHT - padTop - padBottom;

  const isPositive = chart.changePct >= 0;
  const strokeColor = !revealed
    ? '#38BDF8'
    : isPositive
      ? '#10B981'
      : '#F43F5E';
  const glowClass = !revealed
    ? 'chart-glow-sky'
    : isPositive
      ? 'chart-glow-emerald'
      : 'chart-glow-rose';

  const geometry = useMemo(() => {
    const closes = chart.closes;
    const count = closes.length;
    if (count === 0) {
      return {
        linePath: '',
        areaPath: '',
        points: [] as { x: number; y: number }[],
        minVal: 0,
        maxVal: 1,
        yTicks: [] as { y: number; value: number }[],
        startY: padTop + plotHeight / 2,
        monthTicks: [] as { index: number; x: number; label: string }[],
      };
    }

    const rawMin = Math.min(...closes);
    const rawMax = Math.max(...closes);
    const span = Math.max(rawMax - rawMin, rawMax * 0.02, 1);
    const minVal = rawMin - span * 0.08;
    const maxVal = rawMax + span * 0.08;
    const range = maxVal - minVal;

    const getX = (idx: number) =>
      count === 1 ? padLeft + plotWidth / 2 : padLeft + (idx / (count - 1)) * plotWidth;
    const getY = (val: number) => padTop + ((maxVal - val) / range) * plotHeight;

    const points = closes.map((val, idx) => ({
      x: getX(idx),
      y: getY(val),
    }));

    const linePath = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(2)},${pt.y.toFixed(2)}`)
      .join(' ');

    const baselineY = padTop + plotHeight;
    const areaPath = `${linePath} L${points[points.length - 1].x.toFixed(2)},${baselineY.toFixed(
      2,
    )} L${points[0].x.toFixed(2)},${baselineY.toFixed(2)} Z`;

    const yTicks = [0, 0.333, 0.667, 1].map((t) => {
      const val = maxVal - t * range;
      return {
        y: padTop + t * plotHeight,
        value: val,
      };
    });

    const startY = getY(chart.startPrice);

    // Month tick candidates from first trading day of each new month
    const monthStarts: { index: number; label: string }[] = [];
    let lastMonth = '';
    for (let i = 0; i < chart.dates.length; i += 1) {
      const ym = chart.dates[i].slice(0, 7);
      if (ym !== lastMonth) {
        lastMonth = ym;
        monthStarts.push({ index: i, label: formatMonthLabel(chart.dates[i]) });
      }
    }

    const minIndexGap = Math.max(20, Math.floor(count / 6.5));
    const monthTicks: { index: number; x: number; label: string }[] = [];
    for (const item of monthStarts) {
      if (item.index < 5 || item.index > count - 10) continue;
      const prev = monthTicks[monthTicks.length - 1];
      if (!prev || item.index - prev.index >= minIndexGap) {
        monthTicks.push({
          index: item.index,
          x: getX(item.index),
          label: item.label,
        });
      }
    }

    return {
      linePath,
      areaPath,
      points,
      minVal,
      maxVal,
      yTicks,
      startY,
      monthTicks,
    };
  }, [chart, padLeft, padTop, plotWidth, plotHeight]);

  const handlePointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || chart.closes.length === 0) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * SVG_WIDTH;
    const rel = (svgX - padLeft) / plotWidth;
    const clamped = Math.max(0, Math.min(1, rel));
    const idx = Math.round(clamped * (chart.closes.length - 1));
    setHoverIndex(idx);
  };

  const activePoint =
    hoverIndex !== null && geometry.points[hoverIndex]
      ? {
          index: hoverIndex,
          x: geometry.points[hoverIndex].x,
          y: geometry.points[hoverIndex].y,
          price: chart.closes[hoverIndex],
          date: chart.dates[hoverIndex],
          pctFromStart:
            ((chart.closes[hoverIndex] - chart.startPrice) / chart.startPrice) * 100,
        }
      : null;

  const tooltipLeftPct = activePoint
    ? Math.max(12, Math.min(84, (activePoint.x / SVG_WIDTH) * 100))
    : 50;

  return (
    <section
      aria-label="Mystery stock 1-year chart"
      className="rounded-2xl border border-white/10 bg-[#0F131D]/95 p-4 shadow-2xl shadow-black/40 sm:p-6"
    >
      {/* Chart Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        {!revealed ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                1Y Price Chart
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                <EyeOff className="h-3 w-3" />
                Y-Axis Hidden
              </span>
              {difficulty === 'hard' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <Flame className="h-3 w-3" />
                  Hard Mode
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleDates}
              aria-pressed={showDates}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-sky-400/50 ${
                showDates
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              Dates {showDates ? 'On' : 'Off'}
            </button>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-sm font-bold tracking-wide text-white">
                {stock.ticker}
              </span>
              <div>
                <div className="text-base font-semibold text-white sm:text-lg">{stock.name}</div>
                <div className="text-xs text-slate-400">
                  {stock.exchange} · {stock.sector}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="font-mono text-lg font-bold tabular-nums text-white sm:text-xl">
                {formatPrice(chart.endPrice)}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                  isPositive
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {formatChangePct(chart.changePct)} (1Y)
              </span>
            </div>
          </>
        )}
      </div>

      {/* SVG Canvas */}
      <div className="relative select-none">
        {activePoint && (revealed || showDates) && (
          <div
            className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded-lg border border-white/15 bg-[#090B10]/95 px-2.5 py-1.5 text-xs shadow-xl backdrop-blur"
            style={{ left: `${tooltipLeftPct}%` }}
          >
            {revealed ? (
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span className="font-mono font-semibold tabular-nums text-white">
                  {formatPrice(activePoint.price)}
                </span>
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums ${
                    activePoint.pctFromStart >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatChangePct(activePoint.pctFromStart)}
                </span>
                <span className="text-slate-400">· {formatChartDate(activePoint.date)}</span>
              </div>
            ) : (
              <div className="whitespace-nowrap font-medium text-slate-200">
                {formatChartDate(activePoint.date)}
              </div>
            )}
          </div>
        )}

        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="h-52 w-full touch-none sm:h-64 md:h-72"
          onPointerMove={(e) => handlePointer(e.clientX)}
          onPointerDown={(e) => handlePointer(e.clientX)}
          onPointerLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {geometry.yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={padLeft + plotWidth}
                y2={tick.y}
                stroke="rgba(255, 255, 255, 0.06)"
                strokeWidth="1"
              />
              {revealed && (
                <text
                  x={padLeft + plotWidth + 8}
                  y={tick.y + 4}
                  fill="rgba(148, 163, 184, 0.85)"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  {formatAxisPrice(tick.value)}
                </text>
              )}
            </g>
          ))}

          {/* Start-price reference line on reveal */}
          {revealed && (
            <line
              x1={padLeft}
              y1={geometry.startY}
              x2={padLeft + plotWidth}
              y2={geometry.startY}
              stroke="rgba(148, 163, 184, 0.32)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          )}

          {/* Area fill */}
          {geometry.areaPath && (
            <path d={geometry.areaPath} fill={`url(#${gradientId})`} />
          )}

          {/* Price line */}
          {geometry.linePath && (
            <path
              d={geometry.linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={glowClass}
            />
          )}

          {/* X-axis month labels when Dates toggled on or revealed */}
          {datesVisible &&
            geometry.monthTicks.map((tick) => (
              <text
                key={tick.index}
                x={tick.x}
                y={SVG_HEIGHT - 8}
                textAnchor="middle"
                fill="rgba(148, 163, 184, 0.8)"
                fontSize="11"
                fontFamily="var(--font-sans)"
              >
                {tick.label}
              </text>
            ))}

          {/* Hover crosshair & dot */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                y1={padTop}
                x2={activePoint.x}
                y2={padTop + plotHeight}
                stroke="rgba(255, 255, 255, 0.22)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="5.5"
                fill={strokeColor}
                fillOpacity="0.28"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="3.2"
                fill={strokeColor}
                stroke="#090B10"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      </div>
    </section>
  );
}
