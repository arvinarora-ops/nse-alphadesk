#!/usr/bin/env python3
"""
NSE Trading Research Dashboard — Auto-Updating Local Server.
Serves the interactive 7-page dashboard and provides:
  - /api/market-data : auto-updating NSE 200 scanner/technical/fundamental dataset
  - /api/chart       : live multi-timeframe NSE OHLCV + indicators (15m, 1H, 1D, 1W)
                       powering the local TradingView Lightweight Charts™ viewer
  - /api/status      : server & refresh status
"""

import http.server
import json
import os
import socketserver
import threading
import time
import urllib.parse
import urllib.request

from fetch_nse_data import (
    USER_AGENT,
    calc_ema_series,
    calc_macd,
    calc_rolling_vwap,
    calc_rsi_series,
    calc_stoch_rsi_series,
    calc_supertrend,
    calc_vwma_series,
    fetch_all_market_data,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, "market_data.json")
STALE_SECONDS = 300  # Auto-refresh on open if snapshot is older than 5 minutes

_lock = threading.Lock()
_refreshing = False
_cached_bytes = None
_cached_epoch = 0
_chart_cache = {}  # (symbol, tf) -> (epoch, json_bytes)


def load_cached_data():
    global _cached_bytes, _cached_epoch
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, "rb") as fp:
            raw = fp.read()
        try:
            meta = json.loads(raw.decode("utf-8")).get("meta", {})
            _cached_epoch = int(meta.get("fetchedEpoch", 0))
            _cached_bytes = raw
        except Exception:
            pass


def trigger_refresh_async():
    global _refreshing, _cached_bytes, _cached_epoch
    with _lock:
        if _refreshing:
            return False
        _refreshing = True

    def _worker():
        global _refreshing, _cached_bytes, _cached_epoch
        try:
            payload = fetch_all_market_data(DATA_FILE)
            raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
            with _lock:
                if _cached_bytes is None or len(payload.get("stocks", [])) >= 80:
                    _cached_bytes = raw
                    _cached_epoch = payload["meta"]["fetchedEpoch"]
        except Exception as exc:
            print(f"[ERROR] Live refresh failed: {exc}", flush=True)
        finally:
            with _lock:
                _refreshing = False

    threading.Thread(target=_worker, daemon=True).start()
    return True


def fetch_live_chart_tf(symbol, tf="1D"):
    """Fetch live multi-timeframe NSE candles from Moneycontrol and compute indicators."""
    sym = symbol.replace(".NS", "").strip().upper()
    tf = tf if tf in ("15", "60", "1D", "1W") else "1D"
    now = int(time.time())

    with _lock:
        hit = _chart_cache.get((sym, tf))
        if hit and (now - hit[0]) < 60:
            return hit[1]

    lookback_days = {"15": 14, "60": 45, "1D": 380, "1W": 1100}[tf]
    frm = now - lookback_days * 86400
    url = (
        f"https://priceapi.moneycontrol.com/techCharts/indianMarket/stock/history"
        f"?symbol={urllib.parse.quote(sym)}&resolution={tf}&from={frm}&to={now}&countback=260&currencyCode=INR"
    )
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Referer": "https://www.moneycontrol.com/"})
    with urllib.request.urlopen(req, timeout=10) as resp:
        d = json.loads(resp.read().decode("utf-8"))

    if d.get("s") != "ok" or not d.get("c"):
        raise RuntimeError(f"No chart bars returned for {sym} ({tf})")

    ts = d.get("t", [])
    os_, hs, ls, cs, vs = d.get("o", []), d.get("h", []), d.get("l", []), d.get("c", []), d.get("v", [])
    raw_bars = []
    seen_t = set()
    for i in range(len(ts)):
        t_val = int(ts[i])
        c = cs[i] if i < len(cs) else None
        o = os_[i] if i < len(os_) else c
        h = hs[i] if i < len(hs) else c
        l = ls[i] if i < len(ls) else c
        v = vs[i] if i < len(vs) and vs[i] is not None else 0
        if not c or c <= 0 or not h or not l or t_val in seen_t:
            continue
        seen_t.add(t_val)
        # Shift UTC epoch by +5:30 IST so Lightweight Charts renders IST times cleanly
        ist_t = t_val + 19800
        raw_bars.append((ist_t, float(o), float(h), float(l), float(c), int(v)))

    raw_bars.sort(key=lambda x: x[0])
    if len(raw_bars) < 5:
        raise RuntimeError(f"Insufficient bars for {sym} ({tf})")

    highs = [b[2] for b in raw_bars]
    lows = [b[3] for b in raw_bars]
    closes = [b[4] for b in raw_bars]
    vols = [b[5] for b in raw_bars]

    ema20_s = calc_ema_series(closes, 20)
    ema50_s = calc_ema_series(closes, 50)
    vwap_s = calc_rolling_vwap(highs, lows, closes, vols, 20)
    vwma10_s = calc_vwma_series(closes, vols, 10)
    st_s, st_dir_s = calc_supertrend(highs, lows, closes, 10, 3.0)
    rsi_s = calc_rsi_series(closes, 14)
    _, _, macd_hist_s = calc_macd(closes)
    stoch_k_s, stoch_d_s = calc_stoch_rsi_series(rsi_s, 14, 3, 3)

    bars_out = [
        [
            raw_bars[i][0],
            round(raw_bars[i][1], 2),
            round(raw_bars[i][2], 2),
            round(raw_bars[i][3], 2),
            round(raw_bars[i][4], 2),
            raw_bars[i][5],
            round(ema20_s[i], 2),
            round(ema50_s[i], 2),
            round(vwap_s[i], 2),
            round(st_s[i], 2),
            int(st_dir_s[i]),
            round(rsi_s[i], 1),
            round(macd_hist_s[i], 2),
            round(vwma10_s[i], 2),
            round(stoch_k_s[i], 1),
            round(stoch_d_s[i], 1),
        ]
        for i in range(len(raw_bars))
    ]

    body = json.dumps({"symbol": sym, "tf": tf, "bars": bars_out}, separators=(",", ":")).encode("utf-8")
    with _lock:
        _chart_cache[(sym, tf)] = (now, body)
    return body


class DashboardHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        global _cached_bytes, _cached_epoch
        parsed = urllib.parse.urlparse(self.path)
        params = urllib.parse.parse_qs(parsed.query)

        if parsed.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return

        if parsed.path == "/api/status":
            with _lock:
                age = int(time.time() - _cached_epoch) if _cached_epoch else None
                body = json.dumps({
                    "refreshing": _refreshing,
                    "fetchedEpoch": _cached_epoch,
                    "ageSeconds": age,
                    "hasData": _cached_bytes is not None,
                }).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if parsed.path == "/api/chart":
            sym = params.get("symbol", ["RELIANCE"])[0]
            tf = params.get("tf", ["1D"])[0]
            try:
                body = fetch_live_chart_tf(sym, tf)
                self.send_response(200)
            except Exception as exc:
                body = json.dumps({"error": str(exc)}).encode("utf-8")
                self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if parsed.path == "/api/market-data":
            force = params.get("force", ["0"])[0] in ("1", "true", "yes")
            now = time.time()
            with _lock:
                stale = (now - _cached_epoch) > STALE_SECONDS or _cached_bytes is None
            if force:
                payload = fetch_all_market_data(DATA_FILE)
                raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
                with _lock:
                    _cached_bytes = raw
                    _cached_epoch = payload["meta"]["fetchedEpoch"]
            elif stale:
                if _cached_bytes is None:
                    payload = fetch_all_market_data(DATA_FILE)
                    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
                    with _lock:
                        _cached_bytes = raw
                        _cached_epoch = payload["meta"]["fetchedEpoch"]
                else:
                    trigger_refresh_async()

            with _lock:
                body = _cached_bytes or b"{}"
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if parsed.path in ("/", ""):
            self.path = "/index.html"
        return super().do_GET()


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    port = int(os.environ.get("PORT", "8765"))
    load_cached_data()
    if _cached_bytes is None:
        print("No local market snapshot found; fetching initial live NSE dataset...", flush=True)
        payload = fetch_all_market_data(DATA_FILE)
        with _lock:
            globals()["_cached_bytes"] = json.dumps(payload, separators=(",", ":")).encode("utf-8")
            globals()["_cached_epoch"] = payload["meta"]["fetchedEpoch"]

    server = ThreadingHTTPServer(("0.0.0.0", port), DashboardHandler)
    print(f"NSE Trading Research Dashboard listening on http://localhost:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
        server.server_close()


if __name__ == "__main__":
    main()
