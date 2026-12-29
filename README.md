# Chartle

A daily stock-chart guessing game inspired by Wordle. Every day features a new mystery public company shown only by its **1-year daily price chart** (with Y-axis prices hidden). Compare **Sector**, **Market Cap**, **Annual Revenue**, **Employees**, **P/E Ratio**, and **Founded Year** clues to narrow down the company.

Toggle between **Standard** mode (8 guesses, curated daily answers from recognizable companies) and **Hard** mode (6 guesses, daily answers from the entire S&P 500 + notable stocks pool). Each mode keeps its own daily board and streak.

## Development

```bash
npm install
npm run dev
```

## Stock Dataset & Adding Custom Companies

The app serves static market data from `public/data/stocks.json` and `public/data/charts/*.json`.

To refresh the S&P 500 + curated non-S&P 500 dataset (requires [`uv`](https://docs.astral.sh/uv/)):

```bash
npm run fetch-data
```

To force a full refresh bypassing the local metadata cache (`scripts/.cache_fundamentals.json`):

```bash
uv run scripts/fetch_stocks.py --refresh
```

To add or remove recognizable non-S&P 500 companies, edit [`scripts/extra_tickers.json`](scripts/extra_tickers.json) and re-run `npm run fetch-data`. To adjust which companies can appear as **Standard** daily answers, edit [`scripts/standard_tickers.json`](scripts/standard_tickers.json).

## Testing & Production Build

```bash
npm test
npx tsc --noEmit
npm run build
```

## Deployment & Automated Data Refresh

Chartle builds to a static `dist/` bundle (~4.9 MB) suitable for Cloudflare Workers Static Assets (configured via [`wrangler.jsonc`](wrangler.jsonc)) or Cloudflare Pages on the Free plan, with caching headers in [`public/_headers`](public/_headers).

- **Project name:** `chartle` (kept separate from any blog or root-site project)
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable:** `NODE_VERSION = 26` (matches [`.nvmrc`](.nvmrc))

### Running Alongside a Separate Blog on the Same Domain

- **Recommended (Subdomain):** Keep your blog project bound to `yourdomain.com` and attach `chartle.yourdomain.com` in the Cloudflare dashboard for the `chartle` project. Neither `wrangler.jsonc` nor `_headers` hardcodes routes or custom domains, so the two projects cannot collide and keep independent `localStorage` origins.
- **Optional (Subpath):** If you prefer `yourdomain.com/chartle/` via a Cloudflare Worker route, set `VITE_BASE_PATH=/chartle/` in the `chartle` project's build environment variables so all JS/CSS/data requests resolve under `/chartle/`.

[`.github/workflows/refresh-stocks.yml`](.github/workflows/refresh-stocks.yml) runs `uv run scripts/fetch_stocks.py --refresh` weekly (Monday 03:00 UTC) and on manual dispatch, validates the generated dataset (`>= 400` total stocks, `>= 150` Standard stocks, and valid 1Y charts), and commits updated `public/data/` files back to the repository so Cloudflare automatically rebuilds.
