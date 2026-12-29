# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "yfinance>=0.2.50",
#     "requests>=2.32",
#     "beautifulsoup4>=4.12",
#     "lxml>=5.0",
# ]
# ///
"""Fetch S&P 500 + curated extra stock fundamentals and 1Y price charts for Chartle."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import random
import re
import sys
import time
from typing import Any

from bs4 import BeautifulSoup
import pandas as pd
import requests
import yfinance as yf

ROOT_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = Path(__file__).resolve().parent
EXTRA_TICKERS_PATH = SCRIPTS_DIR / "extra_tickers.json"
STANDARD_TICKERS_PATH = SCRIPTS_DIR / "standard_tickers.json"
CACHE_PATH = SCRIPTS_DIR / ".cache_fundamentals.json"
OUTPUT_DIR = ROOT_DIR / "public" / "data"
CHARTS_DIR = OUTPUT_DIR / "charts"

WIKIPEDIA_SP500_URL = "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies"
USER_AGENT = "ChartleDataFetcher/1.0 (https://github.com/chartle)"

# Secondary share classes to exclude when primary class is present
DUAL_CLASS_EXCLUSIONS = {
    "GOOG": "GOOGL",
    "FOX": "FOXA",
    "NWS": "NWSA",
}

CANONICAL_SECTORS = {
    "Information Technology": "Technology",
    "Technology": "Technology",
    "Health Care": "Healthcare",
    "Healthcare": "Healthcare",
    "Financials": "Financials",
    "Financial Services": "Financials",
    "Consumer Discretionary": "Consumer Discretionary",
    "Consumer Cyclical": "Consumer Discretionary",
    "Consumer Staples": "Consumer Staples",
    "Consumer Defensive": "Consumer Staples",
    "Communication Services": "Communication Services",
    "Industrials": "Industrials",
    "Energy": "Energy",
    "Utilities": "Utilities",
    "Real Estate": "Real Estate",
    "Materials": "Materials",
    "Basic Materials": "Materials",
}

EXCHANGE_NAMES = {
    "NMS": "NASDAQ",
    "NGM": "NASDAQ",
    "NCM": "NASDAQ",
    "NAS": "NASDAQ",
    "NYQ": "NYSE",
    "NYS": "NYSE",
    "ASE": "NYSE American",
    "BTS": "Cboe",
    "PCX": "NYSE Arca",
}

CURRENCY_ALIASES = {
    "RMB": "CNY",
}

FOUNDED_YEAR_RE = re.compile(r"\b(1[6-9]\d{2}|20\d{2})\b")
SENTENCE_SPLIT_RE = re.compile(
    r"(?<!\b[A-Z]\.)(?<!\bInc\.)(?<!\bCorp\.)(?<!\bLtd\.)(?<!\bCo\.)(?<!\bU\.S\.)"
    r"(?<!\bL\.P\.)(?<!\bL\.L\.C\.)(?<!\bS\.A\.)(?<!\bN\.V\.)(?<!\bSt\.)"
    r"(?<=[.!?])\s+"
)


def normalize_sector(raw_sector: str | None) -> str | None:
    if not raw_sector:
        return None
    return CANONICAL_SECTORS.get(raw_sector.strip())


def normalize_exchange(raw_exchange: str | None) -> str:
    if not raw_exchange:
        return "US"
    code = raw_exchange.strip().upper()
    return EXCHANGE_NAMES.get(code, code)


def chart_id_for_ticker(ticker: str) -> str:
    return hashlib.sha256(ticker.encode("utf-8")).hexdigest()[:10]


def to_yf_symbol(ticker: str) -> str:
    return ticker.replace(".", "-")


def trim_summary(raw_summary: str | None, max_len: int = 240) -> str:
    if not raw_summary:
        return ""
    cleaned = " ".join(raw_summary.split())
    sentences = [s.strip() for s in SENTENCE_SPLIT_RE.split(cleaned) if s.strip()]
    if not sentences:
        return ""
    if len(sentences) >= 2 and len(sentences[0]) + 1 + len(sentences[1]) <= max_len:
        return f"{sentences[0]} {sentences[1]}"
    return sentences[0]


def fetch_sp500_constituents() -> list[dict[str, Any]]:
    print("Fetching S&P 500 constituents from Wikipedia...")
    resp = requests.get(
        WIKIPEDIA_SP500_URL,
        headers={"User-Agent": USER_AGENT},
        timeout=30,
    )
    resp.raise_for_status()

    soup = BeautifulSoup(resp.text, "lxml")
    table = soup.find("table", {"id": "constituents"}) or soup.find("table", class_="wikitable")
    if table is None:
        raise RuntimeError("Could not locate S&P 500 constituents table on Wikipedia")

    headers = [th.get_text(" ", strip=True).lower() for th in table.find_all("th")]
    col_idx: dict[str, int] = {}
    for i, header in enumerate(headers):
        if "symbol" in header:
            col_idx["symbol"] = i
        elif "security" in header:
            col_idx["security"] = i
        elif "gics sector" in header:
            col_idx["sector"] = i
        elif "sub-industry" in header:
            col_idx["subIndustry"] = i
        elif "founded" in header:
            col_idx["founded"] = i

    required_cols = {"symbol", "security", "sector", "subIndustry", "founded"}
    missing = required_cols - set(col_idx)
    if missing:
        raise RuntimeError(f"Wikipedia table missing expected columns: {missing}")

    rows: list[dict[str, Any]] = []
    seen_tickers: set[str] = set()
    for tr in table.find_all("tr")[1:]:
        cells = tr.find_all(["td", "th"])
        if len(cells) <= max(col_idx.values()):
            continue

        ticker = cells[col_idx["symbol"]].get_text(" ", strip=True).upper()
        name = cells[col_idx["security"]].get_text(" ", strip=True)
        sector = normalize_sector(cells[col_idx["sector"]].get_text(" ", strip=True))
        sub_industry = cells[col_idx["subIndustry"]].get_text(" ", strip=True)
        founded_raw = cells[col_idx["founded"]].get_text(" ", strip=True)
        match = FOUNDED_YEAR_RE.search(founded_raw)
        founded_year = int(match.group(1)) if match else None

        if not ticker or not sector or ticker in seen_tickers:
            continue
        seen_tickers.add(ticker)
        rows.append(
            {
                "ticker": ticker,
                "name": name,
                "sector": sector,
                "subIndustry": sub_industry,
                "foundedYear": founded_year,
                "sp500": True,
            }
        )

    present = {r["ticker"] for r in rows}
    filtered = [
        r
        for r in rows
        if not (r["ticker"] in DUAL_CLASS_EXCLUSIONS and DUAL_CLASS_EXCLUSIONS[r["ticker"]] in present)
    ]
    print(f"Loaded {len(filtered)} S&P 500 entries (after dual-class deduplication).")
    return filtered


def load_extra_tickers(existing_tickers: set[str]) -> list[dict[str, Any]]:
    if not EXTRA_TICKERS_PATH.exists():
        return []
    raw = json.loads(EXTRA_TICKERS_PATH.read_text(encoding="utf-8"))
    extras: list[dict[str, Any]] = []
    for entry in raw:
        ticker = str(entry["ticker"]).strip().upper()
        if not ticker or ticker in existing_tickers:
            continue
        sector = normalize_sector(entry.get("sector"))
        if not sector:
            print(f"Skipping extra ticker {ticker}: invalid sector {entry.get('sector')!r}")
            continue
        extras.append(
            {
                "ticker": ticker,
                "name": str(entry["name"]).strip(),
                "sector": sector,
                "subIndustry": "",
                "foundedYear": int(entry["foundedYear"]),
                "sp500": False,
            }
        )
        existing_tickers.add(ticker)
    print(f"Added {len(extras)} unique extra non-S&P 500 tickers.")
    return extras


def download_1y_charts(entries: list[dict[str, Any]], chunk_size: int = 100) -> dict[str, dict[str, Any]]:
    print(f"Downloading 1Y daily closes for {len(entries)} tickers in chunks of {chunk_size}...")
    charts_by_ticker: dict[str, dict[str, Any]] = {}

    for start in range(0, len(entries), chunk_size):
        chunk = entries[start : start + chunk_size]
        yf_to_display = {to_yf_symbol(item["ticker"]): item["ticker"] for item in chunk}
        yf_symbols = list(yf_to_display.keys())

        df = yf.download(
            tickers=yf_symbols,
            period="1y",
            interval="1d",
            group_by="ticker",
            auto_adjust=True,
            threads=True,
            progress=False,
        )
        if df is None or df.empty:
            continue

        if isinstance(df.columns, pd.MultiIndex):
            top_level = set(df.columns.get_level_values(0))
            for yf_sym, display_ticker in yf_to_display.items():
                if yf_sym not in top_level:
                    continue
                sub = df[yf_sym]
                if "Close" not in sub:
                    continue
                parsed = _extract_chart_series(sub["Close"])
                if parsed:
                    charts_by_ticker[display_ticker] = parsed
        elif len(yf_symbols) == 1 and "Close" in df.columns:
            display_ticker = yf_to_display[yf_symbols[0]]
            parsed = _extract_chart_series(df["Close"])
            if parsed:
                charts_by_ticker[display_ticker] = parsed

        done = min(start + chunk_size, len(entries))
        print(f"  Chart download progress: {done}/{len(entries)}")

    print(f"Valid 1Y chart series downloaded for {len(charts_by_ticker)}/{len(entries)} tickers.")
    return charts_by_ticker


def _extract_chart_series(series: pd.Series) -> dict[str, Any] | None:
    clean = series.dropna()
    if len(clean) < 180:
        return None
    dates = [idx.strftime("%Y-%m-%d") for idx in clean.index]
    closes = [round(float(val), 2) for val in clean.tolist() if math.isfinite(float(val)) and float(val) > 0]
    if len(closes) != len(dates) or len(closes) < 180:
        return None
    start_price = closes[0]
    end_price = closes[-1]
    change_pct = round(((end_price - start_price) / start_price) * 100.0, 2)
    return {
        "dates": dates,
        "closes": closes,
        "startPrice": start_price,
        "endPrice": end_price,
        "changePct": change_pct,
        "high": max(closes),
        "low": min(closes),
    }


def _fetch_single_info(ticker: str) -> tuple[str, dict[str, Any] | None]:
    yf_sym = to_yf_symbol(ticker)
    for attempt in range(3):
        try:
            info = yf.Ticker(yf_sym).info
            if isinstance(info, dict) and info:
                return ticker, {
                    "marketCap": info.get("marketCap"),
                    "totalRevenue": info.get("totalRevenue"),
                    "fullTimeEmployees": info.get("fullTimeEmployees"),
                    "trailingPE": info.get("trailingPE"),
                    "currency": info.get("currency"),
                    "financialCurrency": info.get("financialCurrency"),
                    "exchange": info.get("exchange"),
                    "longBusinessSummary": info.get("longBusinessSummary"),
                    "industry": info.get("industry"),
                    "shortName": info.get("shortName"),
                    "longName": info.get("longName"),
                }
        except Exception:
            pass
        time.sleep(0.5 * (2**attempt) + random.uniform(0.05, 0.25))
    return ticker, None


def fetch_fundamentals(
    entries: list[dict[str, Any]],
    *,
    refresh: bool,
    workers: int,
) -> dict[str, dict[str, Any]]:
    cache: dict[str, dict[str, Any]] = {}
    if not refresh and CACHE_PATH.exists():
        try:
            cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
            print(f"Loaded {len(cache)} cached fundamentals from {CACHE_PATH.name}.")
        except Exception:
            cache = {}

    to_fetch = [e["ticker"] for e in entries if e["ticker"] not in cache]
    if to_fetch:
        print(f"Fetching fundamentals for {len(to_fetch)} tickers with {workers} workers...")
        completed = 0
        with ThreadPoolExecutor(max_workers=workers) as pool:
            futures = {pool.submit(_fetch_single_info, t): t for t in to_fetch}
            for fut in as_completed(futures):
                ticker, info = fut.result()
                if info is not None:
                    cache[ticker] = info
                completed += 1
                if completed % 50 == 0 or completed == len(to_fetch):
                    print(f"  Fundamentals progress: {completed}/{len(to_fetch)}")
        CACHE_PATH.write_text(json.dumps(cache, indent=2), encoding="utf-8")
    else:
        print("All fundamentals already present in local cache.")

    return cache


def fetch_fx_rates_to_usd(currencies: set[str]) -> dict[str, float]:
    rates: dict[str, float] = {"USD": 1.0}
    needed_iso: set[str] = set()
    for raw_cur in currencies:
        if not raw_cur or raw_cur == "USD":
            continue
        if raw_cur in ("GBp", "GBX"):
            needed_iso.add("GBP")
        else:
            iso = CURRENCY_ALIASES.get(raw_cur.upper(), raw_cur.upper())
            if iso != "USD":
                needed_iso.add(iso)

    for iso in sorted(needed_iso):
        pair = f"{iso}USD=X"
        try:
            hist = yf.Ticker(pair).history(period="5d")
            if hist is not None and not hist.empty and "Close" in hist.columns:
                closes = hist["Close"].dropna()
                if not closes.empty:
                    rate = float(closes.iloc[-1])
                    if math.isfinite(rate) and rate > 0:
                        rates[iso] = rate
                        print(f"  FX rate {iso} -> USD: {rate:.6f}")
                        continue
        except Exception as exc:
            print(f"  Warning: failed to fetch FX rate for {pair}: {exc}")
        print(f"  Warning: missing FX rate for {iso}")

    if "GBP" in rates:
        rates["GBp"] = rates["GBP"] / 100.0
        rates["GBX"] = rates["GBP"] / 100.0
    for alias, target in CURRENCY_ALIASES.items():
        if target in rates:
            rates[alias] = rates[target]

    return rates


def resolve_fx_rate(raw_cur: str | None, rates: dict[str, float]) -> float | None:
    if not raw_cur:
        return 1.0
    if raw_cur in rates:
        return rates[raw_cur]
    upper = raw_cur.upper()
    if upper in rates:
        return rates[upper]
    return None


def load_standard_tickers() -> set[str]:
    if not STANDARD_TICKERS_PATH.exists():
        return set()
    raw = json.loads(STANDARD_TICKERS_PATH.read_text(encoding="utf-8"))
    return {str(t).strip().upper() for t in raw if str(t).strip()}


def is_valid_pos_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and math.isfinite(float(value)) and float(value) > 0


def build_dataset(refresh: bool, workers: int) -> None:
    sp500 = fetch_sp500_constituents()
    seen = {item["ticker"] for item in sp500}
    extras = load_extra_tickers(seen)
    all_entries = sp500 + extras
    standard_tickers = load_standard_tickers()

    charts = download_1y_charts(all_entries)
    fundamentals = fetch_fundamentals(all_entries, refresh=refresh, workers=workers)

    currencies: set[str] = set()
    for info in fundamentals.values():
        if info.get("currency"):
            currencies.add(str(info["currency"]))
        if info.get("financialCurrency"):
            currencies.add(str(info["financialCurrency"]))

    print("Resolving FX rates to USD...")
    fx_rates = fetch_fx_rates_to_usd(currencies)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)

    stocks_out: list[dict[str, Any]] = []
    expected_chart_files: set[str] = set()
    skipped_reasons: dict[str, list[str]] = {
        "missing_chart": [],
        "missing_info": [],
        "bad_fundamentals": [],
        "bad_fx": [],
        "bad_founded": [],
    }

    for entry in all_entries:
        ticker = entry["ticker"]
        chart = charts.get(ticker)
        if not chart:
            skipped_reasons["missing_chart"].append(ticker)
            continue

        info = fundamentals.get(ticker)
        if not info:
            skipped_reasons["missing_info"].append(ticker)
            continue

        founded_year = entry.get("foundedYear")
        if not isinstance(founded_year, int) or not (1600 <= founded_year <= 2026):
            skipped_reasons["bad_founded"].append(ticker)
            continue

        raw_mcap = info.get("marketCap")
        raw_rev = info.get("totalRevenue")
        raw_emp = info.get("fullTimeEmployees")
        if not (is_valid_pos_number(raw_mcap) and is_valid_pos_number(raw_rev) and is_valid_pos_number(raw_emp)):
            skipped_reasons["bad_fundamentals"].append(ticker)
            continue

        mcap_cur = info.get("currency") or "USD"
        rev_cur = info.get("financialCurrency") or mcap_cur
        mcap_fx = resolve_fx_rate(str(mcap_cur), fx_rates)
        rev_fx = resolve_fx_rate(str(rev_cur), fx_rates)
        if mcap_fx is None or rev_fx is None:
            skipped_reasons["bad_fx"].append(f"{ticker}({mcap_cur}/{rev_cur})")
            continue

        market_cap_usd = round(float(raw_mcap) * mcap_fx)
        revenue_usd = round(float(raw_rev) * rev_fx)
        employees = int(round(float(raw_emp)))
        if market_cap_usd <= 0 or revenue_usd <= 0 or employees <= 0:
            skipped_reasons["bad_fundamentals"].append(ticker)
            continue

        raw_pe = info.get("trailingPE")
        pe_ratio: float | None = None
        if isinstance(raw_pe, (int, float)) and math.isfinite(float(raw_pe)) and 0 < float(raw_pe) < 10000:
            pe_ratio = round(float(raw_pe), 1)

        cid = chart_id_for_ticker(ticker)
        sub_industry = entry["subIndustry"] or str(info.get("industry") or entry["sector"])
        summary = trim_summary(info.get("longBusinessSummary"))

        stock_record = {
            "ticker": ticker,
            "name": entry["name"],
            "sector": entry["sector"],
            "subIndustry": sub_industry,
            "exchange": normalize_exchange(info.get("exchange")),
            "marketCap": market_cap_usd,
            "revenue": revenue_usd,
            "employees": employees,
            "peRatio": pe_ratio,
            "foundedYear": founded_year,
            "sp500": bool(entry["sp500"]),
            "popular": ticker in standard_tickers,
            "chartId": cid,
            "summary": summary,
        }
        stocks_out.append(stock_record)

        chart_filename = f"{cid}.json"
        expected_chart_files.add(chart_filename)
        (CHARTS_DIR / chart_filename).write_text(json.dumps(chart), encoding="utf-8")

    # Remove stale chart files from prior runs
    for existing_file in CHARTS_DIR.glob("*.json"):
        if existing_file.name not in expected_chart_files:
            existing_file.unlink()

    stocks_out.sort(key=lambda s: s["ticker"])
    (OUTPUT_DIR / "stocks.json").write_text(json.dumps(stocks_out, indent=2), encoding="utf-8")

    sp500_count = sum(1 for s in stocks_out if s["sp500"])
    extra_count = len(stocks_out) - sp500_count
    standard_count = sum(1 for s in stocks_out if s["popular"])
    meta = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "totalStocks": len(stocks_out),
        "sp500Count": sp500_count,
        "extraCount": extra_count,
        "standardCount": standard_count,
    }
    (OUTPUT_DIR / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    print("\n=== Dataset Generation Summary ===")
    print(f"Total valid stocks: {len(stocks_out)} (S&P 500: {sp500_count}, Extra: {extra_count}, Standard: {standard_count})")
    for reason, tickers in skipped_reasons.items():
        if tickers:
            preview = ", ".join(tickers[:12])
            suffix = f" ... (+{len(tickers) - 12} more)" if len(tickers) > 12 else ""
            print(f"Skipped ({reason}, {len(tickers)}): {preview}{suffix}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch Chartle stock metadata and 1Y charts.")
    parser.add_argument("--refresh", action="store_true", help="Bypass local fundamentals cache.")
    parser.add_argument("--workers", type=int, default=8, help="Concurrent Yahoo Finance metadata workers.")
    args = parser.parse_args()

    build_dataset(refresh=args.refresh, workers=max(1, args.workers))
    return 0


if __name__ == "__main__":
    sys.exit(main())
