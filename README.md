# NSE AlphaDesk — 7-Page NSE 200 Trading & Research Dashboard

An interactive, self-contained NSE 200 quantitative trading and research terminal with multi-column sorters, interactive technical & sectoral charts, and automatic live data updates whenever opened.

## Included Pages

1. **Stock Market Scanner** — Scans liquid NSE 200 equities by price momentum, volume (RVOL), daily turnover liquidity (₹ Cr), EMA alignment, and ADX trend strength. Includes watchlist pinning (★).
2. **Breakout Finder** — Identifies 20D/50D confirmed breakouts and stocks approaching key resistance (within 3.5%), confirming across Volume, Price Action, Supertrend (10,3), RSI (14), and EMAs while explicitly flagging false-breakout risks.
3. **Momentum Stock Finder** — Ranks NSE equities by Relative Strength against both **Nifty 50** and their **Sector Index**, Volume Expansion (5D/20D), and Trend Quality (EMA stack + ADX + smoothness).
4. **Technical Analysis (NSE 200)** — Full NSE 200 screener using RSI (14), MACD (12,26,9), VWAP (20D), EMA 20/50/200, Support & Resistance, Bullish/Bearish/Neutral signals, exact Invalidation Levels, and an interactive 60-day Candlestick + Indicator chart.
5. **Fundamental Stock Research** — Company deep-dive & sortable NSE 200 comparison covering latest quarterly Revenue & Net Profit trends, YoY growth, margins, ROE/ROA, Debt/Equity, Operating & Free Cash Flow, Valuation multiples, and major business risks.
6. **Trade Setup & Risk Calculator** — Evaluates shortlisted stocks with customizable trading capital, risk %, max position cap, Entry Zone, Stop-Loss, T1/T2/T3 targets, Risk-to-Reward ratio, exact position size, estimated NSE charges, net payoff ladder, and pre-trade checklist.
7. **Complete Trading Research Report** — Dynamic market regime & breadth overview, interactive Sector Rotation (RRG) map with top sectoral stocks, setups ranked into **Strong / Improving / Weakening / Laggards**, explicit **No-Trade Decision** rules & flagged avoids, plus Markdown export and Print/PDF view.

## Running with Live Auto-Updater

Zero external Python packages required (uses Python 3 standard library only):

```bash
cd /home/antigravity/nse-trading-dashboard
python3 server.py
```

- Opens on port `8765` (override with `PORT=9000 python3 server.py`).
- Automatically refreshes live NSE 200 OHLCV & fundamentals whenever opened if the local snapshot is older than 5 minutes, or on demand via **Sync Now**.

## Manual Refresh & Rebuild

```bash
python3 fetch_nse_data.py market_data.json
python3 build_dashboard.py index.html
```
