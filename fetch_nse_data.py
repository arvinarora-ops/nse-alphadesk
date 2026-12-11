#!/usr/bin/env python3
"""
NSE 200 Live Market Data Fetcher & Quantitative Analytics Engine.
Uses Python standard library only (zero external dependencies) to pull real-time
OHLCV and fundamental data from Yahoo Finance for Nifty 50, 12 NSE Sector Indices,
and 120+ liquid NSE 200 equities, computing full technical, breakout, momentum,
relative-strength, fundamental, trade-setup, and market-report metrics.
"""

import concurrent.futures
import datetime
import html as html_lib
import http.cookiejar
import json
import math
import os
import re
import socket
import statistics
import sys
import time
import urllib.parse
import urllib.request

socket.setdefaulttimeout(7)

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)

SECTOR_INDICES = {
    "Nifty 50": "^NSEI",
    "Banking": "^NSEBANK",
    "Financial Services": "^CNXFIN",
    "IT": "^CNXIT",
    "Pharma": "^CNXPHARMA",
    "Auto": "^CNXAUTO",
    "FMCG": "^CNXFMCG",
    "Metal": "^CNXMETAL",
    "Energy": "^CNXENERGY",
    "Infra": "^CNXINFRA",
    "Realty": "^CNXREALTY",
    "PSU Bank": "^CNXPSUBANK",
    "Consumption": "^CNXCONSUM",
    "Media": "^CNXMEDIA",
}

MC_INDEX_FALLBACKS = {
    "Nifty 50": "in;NSX",
    "Banking": "in;nbx",
    "Financial Services": "in;cnxf",
    "Midcap 100": "in;ccx",
    "BSE Sensex": "in;SEN",
}

EXTRA_INDICES = {
    "Midcap 100": "^NSEMDCP100",
    "BSE Sensex": "^BSESN",
    "India VIX": "^INDIAVIX",
}

# Curated 140+ liquid NSE 200 & F&O universe mapped to their primary NSE Sector Index
NSE_UNIVERSE = [
    # Banking (Private)
    ("HDFCBANK.NS", "HDFC Bank", "Banking"),
    ("ICICIBANK.NS", "ICICI Bank", "Banking"),
    ("KOTAKBANK.NS", "Kotak Mahindra Bank", "Banking"),
    ("AXISBANK.NS", "Axis Bank", "Banking"),
    ("INDUSINDBK.NS", "IndusInd Bank", "Banking"),
    ("FEDERALBNK.NS", "Federal Bank", "Banking"),
    ("IDFCFIRSTB.NS", "IDFC First Bank", "Banking"),
    ("AUBANK.NS", "AU Small Finance Bank", "Banking"),
    ("BANDHANBNK.NS", "Bandhan Bank", "Banking"),
    ("RBLBANK.NS", "RBL Bank Limited", "Banking"),
    ("CUB.NS", "City Union Bank", "Banking"),
    # PSU Bank
    ("SBIN.NS", "State Bank of India", "PSU Bank"),
    ("BANKBARODA.NS", "Bank of Baroda", "PSU Bank"),
    ("BANKINDIA.NS", "Bank of India", "PSU Bank"),
    ("PNB.NS", "Punjab National Bank", "PSU Bank"),
    ("CANBK.NS", "Canara Bank", "PSU Bank"),
    ("UNIONBANK.NS", "Union Bank of India", "PSU Bank"),
    ("INDIANB.NS", "Indian Bank", "PSU Bank"),
    # Financial Services
    ("BAJFINANCE.NS", "Bajaj Finance", "Financial Services"),
    ("BAJAJFINSV.NS", "Bajaj Finserv", "Financial Services"),
    ("JIOFIN.NS", "Jio Financial Services", "Financial Services"),
    ("SHRIRAMFIN.NS", "Shriram Finance", "Financial Services"),
    ("CHOLAFIN.NS", "Cholamandalam Inv & Fin", "Financial Services"),
    ("HDFCLIFE.NS", "HDFC Life Insurance", "Financial Services"),
    ("SBILIFE.NS", "SBI Life Insurance", "Financial Services"),
    ("ICICIPRULI.NS", "ICICI Prudential Life", "Financial Services"),
    ("ICICIGI.NS", "ICICI Lombard General Ins", "Financial Services"),
    ("PFC.NS", "Power Finance Corp", "Financial Services"),
    ("RECLTD.NS", "REC Limited", "Financial Services"),
    ("MUTHOOTFIN.NS", "Muthoot Finance", "Financial Services"),
    ("SBICARD.NS", "SBI Cards", "Financial Services"),
    ("BSE.NS", "BSE Limited", "Financial Services"),
    ("HDFCAMC.NS", "HDFC AMC", "Financial Services"),
    ("KFINTECH.NS", "KFin Technologies Ltd", "Financial Services"),
    ("PNBHOUSING.NS", "PNB Housing Finance Ltd", "Financial Services"),
    # IT
    ("TCS.NS", "Tata Consultancy Services", "IT"),
    ("INFY.NS", "Infosys", "IT"),
    ("HCLTECH.NS", "HCL Technologies", "IT"),
    ("WIPRO.NS", "Wipro", "IT"),
    ("TECHM.NS", "Tech Mahindra", "IT"),
    ("LTIM.NS", "LTIMindtree", "IT"),
    ("PERSISTENT.NS", "Persistent Systems", "IT"),
    ("COFORGE.NS", "Coforge", "IT"),
    ("MPHASIS.NS", "Mphasis", "IT"),
    ("LTTS.NS", "L&T Technology Services", "IT"),
    ("KPITTECH.NS", "KPIT Technologies", "IT"),
    ("TATAELXSI.NS", "Tata Elxsi", "IT"),
    # Pharma & Healthcare
    ("SUNPHARMA.NS", "Sun Pharmaceutical", "Pharma"),
    ("DRREDDY.NS", "Dr. Reddy's Labs", "Pharma"),
    ("CIPLA.NS", "Cipla", "Pharma"),
    ("DIVISLAB.NS", "Divi's Laboratories", "Pharma"),
    ("APOLLOHOSP.NS", "Apollo Hospitals", "Pharma"),
    ("LUPIN.NS", "Lupin", "Pharma"),
    ("AUROPHARMA.NS", "Aurobindo Pharma", "Pharma"),
    ("TORNTPHARM.NS", "Torrent Pharma", "Pharma"),
    ("ZYDUSLIFE.NS", "Zydus Lifesciences", "Pharma"),
    ("ALKEM.NS", "Alkem Laboratories", "Pharma"),
    ("MAXHEALTH.NS", "Max Healthcare", "Pharma"),
    ("BIOCON.NS", "Biocon", "Pharma"),
    ("GLENMARK.NS", "Glenmark Pharmaceuticals", "Pharma"),
    # Auto
    ("M&M.NS", "Mahindra & Mahindra", "Auto"),
    ("MARUTI.NS", "Maruti Suzuki", "Auto"),
    ("TATAMOTORS.NS", "Tata Motors", "Auto"),
    ("BAJAJ-AUTO.NS", "Bajaj Auto", "Auto"),
    ("EICHERMOT.NS", "Eicher Motors", "Auto"),
    ("HEROMOTOCO.NS", "Hero MotoCorp", "Auto"),
    ("TVSMOTOR.NS", "TVS Motor Company", "Auto"),
    ("ASHOKLEY.NS", "Ashok Leyland", "Auto"),
    ("BHARATFORG.NS", "Bharat Forge", "Auto"),
    ("MOTHERSON.NS", "Samvardhana Motherson", "Auto"),
    ("BOSCHLTD.NS", "Bosch", "Auto"),
    ("MRF.NS", "MRF Limited", "Auto"),
    # FMCG
    ("HINDUNILVR.NS", "Hindustan Unilever", "FMCG"),
    ("ITC.NS", "ITC Limited", "FMCG"),
    ("NESTLEIND.NS", "Nestle India", "FMCG"),
    ("BRITANNIA.NS", "Britannia Industries", "FMCG"),
    ("TATACONSUM.NS", "Tata Consumer Products", "FMCG"),
    ("GODREJCP.NS", "Godrej Consumer Products", "FMCG"),
    ("DABUR.NS", "Dabur India", "FMCG"),
    ("MARICO.NS", "Marico", "FMCG"),
    ("COLPAL.NS", "Colgate-Palmolive India", "FMCG"),
    ("VBL.NS", "Varun Beverages", "FMCG"),
    ("UBL.NS", "United Breweries", "FMCG"),
    # Metal
    ("TATASTEEL.NS", "Tata Steel", "Metal"),
    ("JSWSTEEL.NS", "JSW Steel", "Metal"),
    ("HINDALCO.NS", "Hindalco Industries", "Metal"),
    ("VEDL.NS", "Vedanta", "Metal"),
    ("JINDALSTEL.NS", "Jindal Steel & Power", "Metal"),
    ("NMDC.NS", "NMDC Limited", "Metal"),
    ("SAIL.NS", "Steel Authority of India", "Metal"),
    ("NATIONALUM.NS", "National Aluminium (NALCO)", "Metal"),
    ("APLAPOLLO.NS", "APL Apollo Tubes", "Metal"),
    # Energy
    ("RELIANCE.NS", "Reliance Industries", "Energy"),
    ("ONGC.NS", "ONGC", "Energy"),
    ("NTPC.NS", "NTPC Limited", "Energy"),
    ("POWERGRID.NS", "Power Grid Corp", "Energy"),
    ("COALINDIA.NS", "Coal India", "Energy"),
    ("BPCL.NS", "Bharat Petroleum", "Energy"),
    ("IOC.NS", "Indian Oil Corp", "Energy"),
    ("GAIL.NS", "GAIL India", "Energy"),
    ("TATAPOWER.NS", "Tata Power", "Energy"),
    ("ADANIGREEN.NS", "Adani Green Energy", "Energy"),
    ("ADANIPOWER.NS", "Adani Power", "Energy"),
    ("PETRONET.NS", "Petronet LNG", "Energy"),
    # Infra & Capital Goods / Defence
    ("LT.NS", "Larsen & Toubro", "Infra"),
    ("BHARTIARTL.NS", "Bharti Airtel", "Infra"),
    ("ADANIPORTS.NS", "Adani Ports & SEZ", "Infra"),
    ("ADANIENT.NS", "Adani Enterprises", "Infra"),
    ("ULTRACEMCO.NS", "UltraTech Cement", "Infra"),
    ("GRASIM.NS", "Grasim Industries", "Infra"),
    ("AMBUJACEM.NS", "Ambuja Cements", "Infra"),
    ("SHREECEM.NS", "Shree Cement", "Infra"),
    ("SIEMENS.NS", "Siemens India", "Infra"),
    ("ABB.NS", "ABB India", "Infra"),
    ("HAL.NS", "Hindustan Aeronautics", "Infra"),
    ("BEL.NS", "Bharat Electronics", "Infra"),
    ("BHEL.NS", "Bharat Heavy Electricals", "Infra"),
    ("CUMMINSIND.NS", "Cummins India", "Infra"),
    ("CGPOWER.NS", "CG Power & Industrial", "Infra"),
    ("KAYNES.NS", "Kaynes Technology India", "Infra"),
    ("INDIGO.NS", "InterGlobe Aviation", "Infra"),
    ("IRCTC.NS", "IRCTC", "Infra"),
    # Realty
    ("DLF.NS", "DLF Limited", "Realty"),
    ("GODREJPROP.NS", "Godrej Properties", "Realty"),
    ("OBEROIRLTY.NS", "Oberoi Realty", "Realty"),
    ("PRESTIGE.NS", "Prestige Estates", "Realty"),
    ("PHOENIXLTD.NS", "Phoenix Mills", "Realty"),
    ("LODHA.NS", "Macrotech Developers", "Realty"),
    # Consumption / Retail / Consumer Durables
    ("TITAN.NS", "Titan Company", "Consumption"),
    ("TRENT.NS", "Trent Limited", "Consumption"),
    ("ASIANPAINT.NS", "Asian Paints", "Consumption"),
    ("PIDILITIND.NS", "Pidilite Industries", "Consumption"),
    ("HAVELLS.NS", "Havells India", "Consumption"),
    ("DIXON.NS", "Dixon Technologies", "Consumption"),
    ("POLYCAB.NS", "Polycab India", "Consumption"),
    ("VOLTAS.NS", "Voltas", "Consumption"),
    ("DMART.NS", "Avenue Supermarts (DMart)", "Consumption"),
    ("INDHOTEL.NS", "Indian Hotels (Taj)", "Consumption"),
    ("PAGEIND.NS", "Page Industries", "Consumption"),
    ("SRF.NS", "SRF Limited", "Consumption"),
    # Media & Telecom / New Age
    ("ZEEL.NS", "Zee Entertainment", "Media"),
    ("SUNTV.NS", "Sun TV Network", "Media"),
    ("PVRINOX.NS", "PVR INOX", "Media"),
    ("NAUKRI.NS", "Info Edge (Naukri)", "Media"),
    ("ETERNAL.NS", "Eternal (Zomato)", "Consumption"),
]

SECTOR_RISKS = {
    "Banking": "NIM compression under rate-cut cycles, unsecured retail credit-cost normalization, and deposit growth competition.",
    "PSU Bank": "Treasury MTM sensitivity, cyclical corporate/agri slippage risk, and slower fee-income diversification.",
    "Financial Services": "Funding-cost volatility, RBI macroprudential tightening on NBFC/unsecured lending, and cyclical AUM flows.",
    "IT": "US/EU enterprise discretionary IT spend slowdown, BFSI client budget delays, and AI-led pricing pressure on legacy services.",
    "Pharma": "USFDA plant inspection & compliance risk, US generics price erosion, and R&D pipeline execution delays.",
    "Auto": "EV transition capex intensity, raw material (steel/aluminium/rubber) inflation, and rural/urban demand cyclicality.",
    "FMCG": "Rural volume recovery pace, palm oil/agri input inflation, and rising competition from D2C & regional brands.",
    "Metal": "Global commodity price swings, China steel/aluminium export dumping, and coking-coal/energy cost volatility.",
    "Energy": "Crude oil & refining GRM volatility, government fuel-pricing/windfall policy risk, and energy-transition capex.",
    "Infra": "Government capex execution pace, working-capital cycle stretch, and commodity/labour cost escalation on fixed-price orders.",
    "Realty": "Interest-rate sensitivity on mortgage affordability, pre-sales cycle moderation, and project approval delays.",
    "Consumption": "Urban discretionary demand softness, store-expansion margin drag, and competitive intensity in retail/durables.",
    "Media": "Ad-spend cyclicality, linear-TV cord cutting vs OTT content cost inflation, and regulatory/consolidation overhang.",
}


def safe_round(val, digits=2):
    if val is None or (isinstance(val, float) and (math.isnan(val) or math.isinf(val))):
        return None
    return round(float(val), digits)


def fetch_mc_stock_chart(nse_symbol):
    """Fetch 1Y daily OHLCV directly from Moneycontrol TradingView UDF API (fast, exact NSE data)."""
    now = int(time.time())
    yr = now - 375 * 86400
    url = (
        f"https://priceapi.moneycontrol.com/techCharts/indianMarket/stock/history"
        f"?symbol={urllib.parse.quote(nse_symbol)}&resolution=1D&from={yr}&to={now}&countback=265&currencyCode=INR"
    )
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Referer": "https://www.moneycontrol.com/"})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            d = json.loads(resp.read().decode("utf-8"))
        if d.get("s") != "ok":
            return None
        ts = d.get("t", [])
        os_, hs, ls, cs, vs = d.get("o", []), d.get("h", []), d.get("l", []), d.get("c", []), d.get("v", [])
        ist = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
        bars = []
        for i in range(len(ts)):
            c = cs[i] if i < len(cs) else None
            o = os_[i] if i < len(os_) else c
            h = hs[i] if i < len(hs) else c
            l = ls[i] if i < len(ls) else c
            v = vs[i] if i < len(vs) and vs[i] is not None else 0
            if not c or c <= 0 or not h or not l:
                continue
            dt = datetime.datetime.fromtimestamp(ts[i], tz=ist).strftime("%Y-%m-%d")
            bars.append({"d": dt, "o": float(o), "h": float(h), "l": float(l), "c": float(c), "v": int(v)})
        return {"meta": {"symbol": nse_symbol}, "bars": bars} if len(bars) >= 40 else None
    except Exception:
        return None


def fetch_mc_index_chart(mc_symbol, yahoo_symbol):
    """Fetch 1Y daily OHLCV for NSE/BSE benchmark indices from Moneycontrol UDF API."""
    now = int(time.time())
    yr = now - 375 * 86400
    url = (
        f"https://priceapi.moneycontrol.com/techCharts/indianMarket/index/history"
        f"?symbol={urllib.parse.quote(mc_symbol)}&resolution=1D&from={yr}&to={now}&countback=265&currencyCode=INR"
    )
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Referer": "https://www.moneycontrol.com/"})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            d = json.loads(resp.read().decode("utf-8"))
        if d.get("s") != "ok":
            return None
        ts = d.get("t", [])
        os_, hs, ls, cs, vs = d.get("o", []), d.get("h", []), d.get("l", []), d.get("c", []), d.get("v", [])
        ist = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
        bars = []
        for i in range(len(ts)):
            c = cs[i] if i < len(cs) else None
            o = os_[i] if i < len(os_) else c
            h = hs[i] if i < len(hs) else c
            l = ls[i] if i < len(ls) else c
            v = vs[i] if i < len(vs) and vs[i] is not None else 0
            if not c or c <= 0 or not h or not l:
                continue
            dt = datetime.datetime.fromtimestamp(ts[i], tz=ist).strftime("%Y-%m-%d")
            bars.append({"d": dt, "o": float(o), "h": float(h), "l": float(l), "c": float(c), "v": int(v)})
        return {"meta": {"symbol": yahoo_symbol}, "bars": bars} if len(bars) >= 20 else None
    except Exception:
        return None


def fetch_yahoo_chart(symbol, range_str="1y", interval="1d", host="query1.finance.yahoo.com"):
    url = (
        f"https://{host}/v8/finance/chart/"
        f"{urllib.parse.quote(symbol)}?range={range_str}&interval={interval}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        res = data["chart"]["result"][0]
        meta = res["meta"]
        timestamps = res.get("timestamp", [])
        quote = res["indicators"]["quote"][0]
        opens = quote.get("open", [])
        highs = quote.get("high", [])
        lows = quote.get("low", [])
        closes = quote.get("close", [])
        vols = quote.get("volume", [])

        bars = []
        ist = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
        for i in range(len(timestamps)):
            c = closes[i]
            o = opens[i]
            h = highs[i]
            l = lows[i]
            v = vols[i] if vols[i] is not None else 0
            if c is None or o is None or h is None or l is None:
                continue
            if c <= 0 or h <= 0 or l <= 0:
                continue
            dt = datetime.datetime.fromtimestamp(timestamps[i], tz=ist).strftime("%Y-%m-%d")
            bars.append({
                "d": dt,
                "o": float(o),
                "h": float(h),
                "l": float(l),
                "c": float(c),
                "v": int(v),
            })
        return {"meta": meta, "bars": bars}
    except Exception:
        return None


def get_yahoo_session():
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    opener.addheaders = [("User-Agent", USER_AGENT), ("Accept", "*/*")]
    try:
        opener.open("https://fc.yahoo.com", timeout=6)
    except Exception:
        pass
    for host in ("query2.finance.yahoo.com", "query1.finance.yahoo.com"):
        try:
            crumb = opener.open(f"https://{host}/v1/test/getcrumb", timeout=8).read().decode().strip()
            if crumb and "Too Many" not in crumb:
                return opener, crumb
        except Exception:
            time.sleep(0.4)
    return opener, None


def fetch_yahoo_batch_quotes(opener, crumb, symbols):
    """Fetch key valuation metrics in batches of 35 symbols (only ~4 HTTP requests total!)."""
    out = {}
    if not crumb:
        return out
    for i in range(0, len(symbols), 35):
        chunk = symbols[i:i + 35]
        host = "query1.finance.yahoo.com" if (i // 35) % 2 == 0 else "query2.finance.yahoo.com"
        url = (
            f"https://{host}/v7/finance/quote"
            f"?symbols={urllib.parse.quote(','.join(chunk))}&crumb={urllib.parse.quote(crumb)}"
        )
        try:
            with opener.open(url, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            for q in data.get("quoteResponse", {}).get("result", []):
                sym = q.get("symbol")
                if not sym:
                    continue
                mcap = q.get("marketCap")
                div_y = q.get("trailingAnnualDividendYield")
                out[sym] = {
                    "marketCapCr": safe_round(mcap / 1e7, 1) if mcap else None,
                    "pe": safe_round(q.get("trailingPE"), 2),
                    "fwdPe": safe_round(q.get("forwardPE"), 2),
                    "pb": safe_round(q.get("priceToBook"), 2),
                    "divYield": safe_round(div_y * 100.0, 2) if div_y is not None else None,
                }
        except Exception:
            pass
        time.sleep(0.15)
    return out


def fetch_yahoo_fundamentals(opener, crumb, symbol, idx=0):
    if not crumb:
        return {}
    modules = "financialData,defaultKeyStatistics,summaryDetail,price,assetProfile,incomeStatementHistoryQuarterly"
    host = "query2.finance.yahoo.com" if idx % 2 == 0 else "query1.finance.yahoo.com"
    url = (
        f"https://{host}/v10/finance/quoteSummary/"
        f"{urllib.parse.quote(symbol)}?modules={modules}&crumb={urllib.parse.quote(crumb)}"
    )
    time.sleep(0.06)
    try:
        with opener.open(url, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        res = data["quoteSummary"]["result"][0]
        fd = res.get("financialData", {}) or {}
        ks = res.get("defaultKeyStatistics", {}) or {}
        sd = res.get("summaryDetail", {}) or {}
        pr = res.get("price", {}) or {}
        ap = res.get("assetProfile", {}) or {}
        isq = (res.get("incomeStatementHistoryQuarterly", {}) or {}).get("incomeStatementHistory", []) or []

        def raw(d, key):
            v = d.get(key)
            if isinstance(v, dict):
                return v.get("raw")
            return v

        def to_cr(val):
            return safe_round(val / 1e7, 1) if val is not None else None

        quarters = []
        for q in isq[:4]:
            end_dt = (q.get("endDate") or {}).get("fmt", "")
            rev = raw(q, "totalRevenue")
            ni = raw(q, "netIncome")
            ebit = raw(q, "ebit")
            if end_dt and (rev is not None or ni is not None):
                quarters.append({
                    "date": end_dt,
                    "revCr": to_cr(rev),
                    "niCr": to_cr(ni),
                    "ebitCr": to_cr(ebit),
                })
        quarters.reverse()

        de_raw = raw(fd, "debtToEquity")
        de_ratio = safe_round(de_raw / 100.0, 2) if de_raw is not None else None

        return {
            "marketCapCr": to_cr(raw(pr, "marketCap") or raw(sd, "marketCap")),
            "pe": safe_round(raw(sd, "trailingPE"), 2),
            "fwdPe": safe_round(raw(ks, "forwardPE") or raw(sd, "forwardPE"), 2),
            "pb": safe_round(raw(ks, "priceToBook"), 2),
            "evEbitda": safe_round(raw(ks, "enterpriseToEbitda"), 2),
            "divYield": safe_round((raw(sd, "dividendYield") or 0) * 100.0, 2) if raw(sd, "dividendYield") is not None else None,
            "revGrowth": safe_round((raw(fd, "revenueGrowth") or 0) * 100.0, 1) if raw(fd, "revenueGrowth") is not None else None,
            "earnGrowth": safe_round((raw(fd, "earningsGrowth") or 0) * 100.0, 1) if raw(fd, "earningsGrowth") is not None else None,
            "opMargin": safe_round((raw(fd, "operatingMargins") or 0) * 100.0, 1) if raw(fd, "operatingMargins") is not None else None,
            "netMargin": safe_round((raw(fd, "profitMargins") or 0) * 100.0, 1) if raw(fd, "profitMargins") is not None else None,
            "roe": safe_round((raw(fd, "returnOnEquity") or 0) * 100.0, 1) if raw(fd, "returnOnEquity") is not None else None,
            "roa": safe_round((raw(fd, "returnOnAssets") or 0) * 100.0, 1) if raw(fd, "returnOnAssets") is not None else None,
            "debtToEquity": de_ratio,
            "totalDebtCr": to_cr(raw(fd, "totalDebt")),
            "totalCashCr": to_cr(raw(fd, "totalCash")),
            "ocfCr": to_cr(raw(fd, "operatingCashflow")),
            "fcfCr": to_cr(raw(fd, "freeCashflow")),
            "revenueCr": to_cr(raw(fd, "totalRevenue")),
            "targetMeanPrice": safe_round(raw(fd, "targetMeanPrice"), 2),
            "analystRec": fd.get("recommendationKey", ""),
            "industry": ap.get("industry", ""),
            "summary": (ap.get("longBusinessSummary", "") or "")[:360],
            "quarters": quarters,
        }
    except Exception:
        return {}


# ---------------- TECHNICAL INDICATOR ENGINE ----------------

def calc_ema_series(values, period):
    if not values:
        return []
    k = 2.0 / (period + 1)
    ema = [values[0]]
    for v in values[1:]:
        ema.append(v * k + ema[-1] * (1 - k))
    return ema


def calc_rsi_series(closes, period=14):
    n = len(closes)
    if n < period + 1:
        return [50.0] * n
    gains = [0.0] * n
    losses = [0.0] * n
    for i in range(1, n):
        diff = closes[i] - closes[i - 1]
        if diff > 0:
            gains[i] = diff
        else:
            losses[i] = -diff
    avg_gain = sum(gains[1:period + 1]) / period
    avg_loss = sum(losses[1:period + 1]) / period
    rsi = [50.0] * n
    for i in range(period, n):
        if i > period:
            avg_gain = (avg_gain * (period - 1) + gains[i]) / period
            avg_loss = (avg_loss * (period - 1) + losses[i]) / period
        if avg_loss == 0:
            rsi[i] = 100.0
        else:
            rs = avg_gain / avg_loss
            rsi[i] = 100.0 - (100.0 / (1.0 + rs))
    return rsi


def calc_macd(closes):
    ema12 = calc_ema_series(closes, 12)
    ema26 = calc_ema_series(closes, 26)
    macd_line = [a - b for a, b in zip(ema12, ema26)]
    signal_line = calc_ema_series(macd_line, 9)
    hist = [m - s for m, s in zip(macd_line, signal_line)]
    return macd_line, signal_line, hist


def calc_atr_series(highs, lows, closes, period=14):
    n = len(closes)
    if n < 2:
        return [0.0] * n
    tr = [highs[0] - lows[0]]
    for i in range(1, n):
        tr.append(max(
            highs[i] - lows[i],
            abs(highs[i] - closes[i - 1]),
            abs(lows[i] - closes[i - 1]),
        ))
    atr = [0.0] * n
    if n <= period:
        avg = sum(tr) / n
        return [avg] * n
    first_atr = sum(tr[1:period + 1]) / period
    atr[period] = first_atr
    for i in range(period + 1, n):
        atr[i] = (atr[i - 1] * (period - 1) + tr[i]) / period
    for i in range(period):
        atr[i] = first_atr
    return atr


def calc_adx(highs, lows, closes, period=14):
    n = len(closes)
    if n < period * 2 + 2:
        return 20.0, 20.0, 20.0
    plus_dm = [0.0] * n
    minus_dm = [0.0] * n
    tr = [0.0] * n
    for i in range(1, n):
        up = highs[i] - highs[i - 1]
        down = lows[i - 1] - lows[i]
        plus_dm[i] = up if (up > down and up > 0) else 0.0
        minus_dm[i] = down if (down > up and down > 0) else 0.0
        tr[i] = max(
            highs[i] - lows[i],
            abs(highs[i] - closes[i - 1]),
            abs(lows[i] - closes[i - 1]),
        )
    tr_s = sum(tr[1:period + 1])
    pdm_s = sum(plus_dm[1:period + 1])
    mdm_s = sum(minus_dm[1:period + 1])
    dx_list = []
    pdi = 0.0
    mdi = 0.0
    for i in range(period + 1, n):
        tr_s = tr_s - (tr_s / period) + tr[i]
        pdm_s = pdm_s - (pdm_s / period) + plus_dm[i]
        mdm_s = mdm_s - (mdm_s / period) + minus_dm[i]
        if tr_s > 0:
            pdi = 100.0 * pdm_s / tr_s
            mdi = 100.0 * mdm_s / tr_s
        denom = pdi + mdi
        dx = 100.0 * abs(pdi - mdi) / denom if denom > 0 else 0.0
        dx_list.append(dx)
    if len(dx_list) < period:
        return (sum(dx_list) / len(dx_list) if dx_list else 20.0), pdi, mdi
    adx = sum(dx_list[:period]) / period
    for dx in dx_list[period:]:
        adx = (adx * (period - 1) + dx) / period
    return adx, pdi, mdi


def calc_supertrend(highs, lows, closes, period=10, multiplier=3.0):
    n = len(closes)
    atr = calc_atr_series(highs, lows, closes, period)
    hl2 = [(h + l) / 2.0 for h, l in zip(highs, lows)]
    basic_ub = [hl2[i] + multiplier * atr[i] for i in range(n)]
    basic_lb = [hl2[i] - multiplier * atr[i] for i in range(n)]
    final_ub = [basic_ub[0]] * n
    final_lb = [basic_lb[0]] * n
    st = [basic_lb[0]] * n
    direction = [1] * n  # 1 = bullish, -1 = bearish

    for i in range(1, n):
        final_ub[i] = (
            basic_ub[i]
            if (basic_ub[i] < final_ub[i - 1] or closes[i - 1] > final_ub[i - 1])
            else final_ub[i - 1]
        )
        final_lb[i] = (
            basic_lb[i]
            if (basic_lb[i] > final_lb[i - 1] or closes[i - 1] < final_lb[i - 1])
            else final_lb[i - 1]
        )
        if direction[i - 1] == -1:
            if closes[i] > final_ub[i]:
                direction[i] = 1
                st[i] = final_lb[i]
            else:
                direction[i] = -1
                st[i] = final_ub[i]
        else:
            if closes[i] < final_lb[i]:
                direction[i] = -1
                st[i] = final_ub[i]
            else:
                direction[i] = 1
                st[i] = final_lb[i]
    return st, direction


def calc_rolling_vwap(highs, lows, closes, vols, window=20):
    n = len(closes)
    vwap = []
    for i in range(n):
        start = max(0, i - window + 1)
        pv = 0.0
        vv = 0.0
        for j in range(start, i + 1):
            tp = (highs[j] + lows[j] + closes[j]) / 3.0
            vol = vols[j] if vols[j] > 0 else 1
            pv += tp * vol
            vv += vol
        vwap.append(pv / vv if vv > 0 else closes[i])
    return vwap


def calc_vwma_series(closes, vols, period=10):
    """Volume Weighted Moving Average (10-period): Sum(Close * Volume) / Sum(Volume)."""
    n = len(closes)
    vwma = []
    for i in range(n):
        start = max(0, i - period + 1)
        cv = 0.0
        vv = 0.0
        for j in range(start, i + 1):
            vol = vols[j] if vols[j] > 0 else 1
            cv += closes[j] * vol
            vv += vol
        vwma.append(cv / vv if vv > 0 else closes[i])
    return vwma


def calc_sma_series(values, period):
    n = len(values)
    out = []
    for i in range(n):
        start = max(0, i - period + 1)
        win = values[start:i + 1]
        out.append(sum(win) / len(win) if win else 0.0)
    return out


def calc_stoch_rsi_series(rsi_series, stoch_len=14, k_smooth=3, d_smooth=3):
    """Standard TradingView Stochastic RSI (14, 14, 3, 3) returning (%K, %D) series on 0..100 scale."""
    n = len(rsi_series)
    raw = []
    for i in range(n):
        start = max(0, i - stoch_len + 1)
        win = rsi_series[start:i + 1]
        lo = min(win)
        hi = max(win)
        if hi - lo <= 1e-9:
            raw.append(50.0)
        else:
            raw.append(((rsi_series[i] - lo) / (hi - lo)) * 100.0)
    k_series = calc_sma_series(raw, k_smooth)
    d_series = calc_sma_series(k_series, d_smooth)
    return k_series, d_series


def calc_r_squared(closes):
    n = len(closes)
    if n < 10:
        return 0.5
    ys = [math.log(max(c, 0.01)) for c in closes]
    xs = list(range(n))
    mx = sum(xs) / n
    my = sum(ys) / n
    ss_xx = sum((x - mx) ** 2 for x in xs)
    ss_yy = sum((y - my) ** 2 for y in ys)
    ss_xy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    if ss_xx == 0 or ss_yy == 0:
        return 0.0
    r = ss_xy / math.sqrt(ss_xx * ss_yy)
    return r * r


def pct_return(closes, lookback):
    if len(closes) <= lookback or closes[-1 - lookback] <= 0:
        return 0.0
    return ((closes[-1] - closes[-1 - lookback]) / closes[-1 - lookback]) * 100.0


def build_index_metrics(name, symbol, chart_data, nifty_returns=None):
    bars = chart_data["bars"]
    closes = [b["c"] for b in bars]
    opens = [b["o"] for b in bars]
    highs = [b["h"] for b in bars]
    lows = [b["l"] for b in bars]
    vols = [b.get("v", 0) or 0 for b in bars]
    ltp = closes[-1]
    prev = closes[-2] if len(closes) >= 2 else ltp
    chg_1d = ((ltp - prev) / prev * 100.0) if prev else 0.0
    ret_1w = pct_return(closes, 5)
    ret_1m = pct_return(closes, 21)
    ret_3m = pct_return(closes, 63)
    ret_6m = pct_return(closes, 126)
    ema20 = calc_ema_series(closes, 20)[-1]
    ema50 = calc_ema_series(closes, 50)[-1]
    ema200 = calc_ema_series(closes, 200)[-1]
    rsi = calc_rsi_series(closes, 14)[-1]
    adx, _, _ = calc_adx(highs, lows, closes, 14)

    last_open = opens[-1] if opens else ltp
    last_high = highs[-1] if highs else ltp
    last_low = lows[-1] if lows else ltp
    last_vol = vols[-1] if vols else 0
    recent_vols = [v for v in vols[-21:-1] if v > 0]
    avg_vol = int(sum(recent_vols) / len(recent_vols)) if recent_vols else last_vol
    rvol = (last_vol / avg_vol) if (avg_vol > 0 and last_vol > 0) else 1.0
    typical_vwap = (last_high + last_low + ltp) / 3.0
    recent_highs = highs[-20:] if len(highs) >= 5 else highs
    recent_lows = lows[-20:] if len(lows) >= 5 else lows
    resistance = max(recent_highs) if recent_highs else ltp * 1.015
    support = min(recent_lows) if recent_lows else ltp * 0.985

    rs_1m = ret_1m - (nifty_returns["ret1m"] if nifty_returns else ret_1m)
    rs_3m = ret_3m - (nifty_returns["ret3m"] if nifty_returns else ret_3m)
    rs_1w = ret_1w - (nifty_returns["ret1w"] if nifty_returns else ret_1w)

    # Sector Rotation Quadrant (RRG-style)
    if rs_3m >= 0 and rs_1m >= 0:
        quadrant = "Leading"
    elif rs_3m < 0 and rs_1m >= 0:
        quadrant = "Improving"
    elif rs_3m >= 0 and rs_1m < 0:
        quadrant = "Weakening"
    else:
        quadrant = "Lagging"

    trend = "Bullish" if (ltp > ema20 and ema20 > ema50) else ("Bearish" if (ltp < ema20 and ema20 < ema50) else "Neutral")

    return {
        "name": name,
        "symbol": symbol,
        "price": safe_round(ltp, 2),
        "prevClose": safe_round(prev, 2),
        "open": safe_round(last_open, 2),
        "high": safe_round(last_high, 2),
        "low": safe_round(last_low, 2),
        "volume": int(last_vol),
        "avgVolume": int(avg_vol),
        "rvol": safe_round(max(0.5, min(4.5, rvol)), 2),
        "vwap": safe_round(typical_vwap, 2),
        "support": safe_round(support, 2),
        "resistance": safe_round(resistance, 2),
        "chg1d": safe_round(chg_1d, 2),
        "ret1w": safe_round(ret_1w, 2),
        "ret1m": safe_round(ret_1m, 2),
        "ret3m": safe_round(ret_3m, 2),
        "ret6m": safe_round(ret_6m, 2),
        "rs1w": safe_round(rs_1w, 2),
        "rs1m": safe_round(rs_1m, 2),
        "rs3m": safe_round(rs_3m, 2),
        "ema20": safe_round(ema20, 2),
        "ema50": safe_round(ema50, 2),
        "ema200": safe_round(ema200, 2),
        "rsi": safe_round(rsi, 1),
        "adx": safe_round(adx, 1),
        "trend": trend,
        "quadrant": quadrant,
        "high52w": safe_round(max(highs), 2),
        "low52w": safe_round(min(lows), 2),
    }


def analyze_stock(symbol, name, sector, chart_data, fund_data, nifty_metrics, sector_metrics):
    bars = chart_data["bars"]
    if len(bars) < 40:
        return None

    opens = [b["o"] for b in bars]
    highs = [b["h"] for b in bars]
    lows = [b["l"] for b in bars]
    closes = [b["c"] for b in bars]
    vols = [b["v"] for b in bars]
    n = len(bars)

    ltp = closes[-1]
    prev_c = closes[-2]
    chg_1d = ((ltp - prev_c) / prev_c * 100.0) if prev_c > 0 else 0.0
    ret_1w = pct_return(closes, 5)
    ret_1m = pct_return(closes, 21)
    ret_3m = pct_return(closes, min(63, n - 1))
    ret_6m = pct_return(closes, min(126, n - 1))

    high_52w = max(highs)
    low_52w = min(lows)
    dist_52w_high = ((ltp - high_52w) / high_52w * 100.0) if high_52w > 0 else 0.0

    # Volume & Liquidity
    vol_today = vols[-1]
    avg_vol_20 = sum(vols[-21:-1]) / 20.0 if n > 21 else (sum(vols) / n)
    avg_vol_5 = sum(vols[-5:]) / 5.0
    rvol = (vol_today / avg_vol_20) if avg_vol_20 > 0 else 1.0
    vol_expansion = (avg_vol_5 / avg_vol_20) if avg_vol_20 > 0 else 1.0
    turnover_cr = (ltp * avg_vol_20) / 1e7
    today_turnover_cr = (ltp * vol_today) / 1e7

    if turnover_cr >= 200:
        liquidity_tier = "Institutional"
    elif turnover_cr >= 50:
        liquidity_tier = "High"
    elif turnover_cr >= 15:
        liquidity_tier = "Moderate"
    else:
        liquidity_tier = "Low"

    # Indicators
    ema20_s = calc_ema_series(closes, 20)
    ema50_s = calc_ema_series(closes, 50)
    ema200_s = calc_ema_series(closes, 200)
    ema20, ema50, ema200 = ema20_s[-1], ema50_s[-1], ema200_s[-1]
    dist_ema20 = ((ltp - ema20) / ema20 * 100.0) if ema20 > 0 else 0.0

    if ltp > ema20 > ema50 > ema200:
        ema_align = "Full Bullish"
    elif ltp > ema20 and ltp > ema50:
        ema_align = "Bullish"
    elif ltp < ema20 < ema50 < ema200:
        ema_align = "Full Bearish"
    elif ltp < ema20 and ltp < ema50:
        ema_align = "Bearish"
    else:
        ema_align = "Mixed"

    rsi_s = calc_rsi_series(closes, 14)
    rsi = rsi_s[-1]
    rsi_prev5 = rsi_s[-6] if n > 6 else rsi

    macd_s, macd_sig_s, macd_hist_s = calc_macd(closes)
    macd_val = macd_s[-1]
    macd_sig = macd_sig_s[-1]
    macd_hist = macd_hist_s[-1]
    macd_hist_prev = macd_hist_s[-2]
    if macd_hist > 0 and macd_hist_prev <= 0:
        macd_state = "Bullish Cross"
    elif macd_hist < 0 and macd_hist_prev >= 0:
        macd_state = "Bearish Cross"
    elif macd_val > macd_sig:
        macd_state = "Bullish"
    else:
        macd_state = "Bearish"

    atr_s = calc_atr_series(highs, lows, closes, 14)
    atr = atr_s[-1]
    atr_pct = (atr / ltp * 100.0) if ltp > 0 else 2.0

    adx, plus_di, minus_di = calc_adx(highs, lows, closes, 14)
    st_s, st_dir_s = calc_supertrend(highs, lows, closes, 10, 3.0)
    st_val = st_s[-1]
    st_dir = "Bullish" if st_dir_s[-1] == 1 else "Bearish"
    st_recent_flip = (
        "Flipped Bullish"
        if (st_dir_s[-1] == 1 and any(d == -1 for d in st_dir_s[-4:-1]))
        else (
            "Flipped Bearish"
            if (st_dir_s[-1] == -1 and any(d == 1 for d in st_dir_s[-4:-1]))
            else "Steady"
        )
    )

    vwap_s = calc_rolling_vwap(highs, lows, closes, vols, 20)
    vwap = vwap_s[-1]
    vwap_pct = ((ltp - vwap) / vwap * 100.0) if vwap > 0 else 0.0

    vwma_s = calc_vwma_series(closes, vols, 10)
    vwma10 = vwma_s[-1]
    vwma_pct = ((ltp - vwma10) / vwma10 * 100.0) if vwma10 > 0 else 0.0

    stoch_k_s, stoch_d_s = calc_stoch_rsi_series(rsi_s, 14, 3, 3)
    stoch_k = stoch_k_s[-1]
    stoch_d = stoch_d_s[-1]
    stoch_k_prev = stoch_k_s[-2] if n >= 2 else stoch_k
    stoch_d_prev = stoch_d_s[-2] if n >= 2 else stoch_d
    if stoch_k > stoch_d and stoch_k_prev <= stoch_d_prev:
        stoch_state = "Bullish Cross"
    elif stoch_k < stoch_d and stoch_k_prev >= stoch_d_prev:
        stoch_state = "Bearish Cross"
    elif stoch_k >= 80:
        stoch_state = "Overbought"
    elif stoch_k <= 20:
        stoch_state = "Oversold"
    elif stoch_k >= stoch_d:
        stoch_state = "Bullish"
    else:
        stoch_state = "Bearish"

    # Support & Resistance (Exclude today's bar for clean prior breakout reference)
    prior_20_high = max(highs[-21:-1]) if n > 21 else max(highs[:-1])
    prior_50_high = max(highs[-51:-1]) if n > 51 else max(highs[:-1])
    prior_20_low = min(lows[-21:-1]) if n > 21 else min(lows[:-1])
    prior_50_low = min(lows[-51:-1]) if n > 51 else min(lows[:-1])

    resistance_1 = prior_20_high
    resistance_2 = max(prior_50_high, high_52w)
    support_1 = prior_20_low
    support_2 = prior_50_low

    dist_res_pct = ((ltp - resistance_1) / resistance_1 * 100.0) if resistance_1 > 0 else 0.0
    dist_res50_pct = ((ltp - prior_50_high) / prior_50_high * 100.0) if prior_50_high > 0 else 0.0

    # Price Action Bar Quality
    bar_range = max(highs[-1] - lows[-1], 0.01)
    upper_wick_pct = ((highs[-1] - max(opens[-1], closes[-1])) / bar_range) * 100.0
    close_pos_pct = ((closes[-1] - lows[-1]) / bar_range) * 100.0

    # Breakout Engine & False-Breakout Risk Flags
    false_bo_flags = []
    if rvol < 1.2:
        false_bo_flags.append(f"Low Volume ({rvol:.2f}x RVOL)")
    if upper_wick_pct > 35:
        false_bo_flags.append(f"Upper Wick Rejection ({upper_wick_pct:.0f}%)")
    if rsi > 75:
        false_bo_flags.append(f"Overbought RSI ({rsi:.1f})")
    if dist_ema20 > 8.0:
        false_bo_flags.append(f"Extended +{dist_ema20:.1f}% vs 20 EMA")
    if st_dir == "Bearish":
        false_bo_flags.append("Supertrend Bearish Conflict")
    if ltp < ema200:
        false_bo_flags.append("Below 200 EMA (Counter-Trend)")
    if close_pos_pct < 45 and chg_1d > 0:
        false_bo_flags.append("Weak Close in Daily Range")
    if ltp > prior_20_high and rsi < rsi_prev5 - 2:
        false_bo_flags.append("RSI Bearish Divergence")

    # Classify breakout state
    is_50d_bo = ltp > prior_50_high
    is_20d_bo = ltp > prior_20_high
    near_20d_res = -3.5 <= dist_res_pct <= 0.0
    near_50d_res = -3.5 <= dist_res50_pct <= 0.0

    if is_50d_bo and rvol >= 1.3 and st_dir == "Bullish" and upper_wick_pct <= 35:
        bo_status = "50D Confirmed Breakout"
    elif is_20d_bo and rvol >= 1.25 and st_dir == "Bullish" and upper_wick_pct <= 38:
        bo_status = "20D Confirmed Breakout"
    elif is_20d_bo or is_50d_bo:
        bo_status = "Unconfirmed Breakout"
    elif (near_20d_res or near_50d_res) and ltp > ema20 and st_dir == "Bullish":
        bo_status = "Approaching Resistance"
    elif ltp < prior_20_low and st_dir == "Bearish":
        bo_status = "Breakdown"
    else:
        bo_status = "Consolidating"

    # Breakout Confirmation Score (0-100)
    bo_score = 0
    if is_50d_bo:
        bo_score += 30
    elif is_20d_bo:
        bo_score += 24
    elif near_20d_res or near_50d_res:
        bo_score += 18 + max(0, (3.5 + max(dist_res_pct, dist_res50_pct)) * 1.5)
    else:
        bo_score += max(0, 12 + dist_res_pct)

    bo_score += min(20, max(0, (rvol - 0.7) * 15))
    if st_dir == "Bullish":
        bo_score += 15
    if 52 <= rsi <= 72:
        bo_score += 15
    elif 45 <= rsi < 52 or 72 < rsi <= 78:
        bo_score += 8
    if ema_align == "Full Bullish":
        bo_score += 12
    elif ema_align == "Bullish":
        bo_score += 8
    if close_pos_pct >= 65:
        bo_score += 8
    bo_score = max(0, min(100, round(bo_score)))

    # False-breakout risk score (0-100)
    fb_risk_score = min(100, len(false_bo_flags) * 22 + (15 if upper_wick_pct > 45 else 0) + (15 if rvol < 0.85 else 0))
    if fb_risk_score >= 55:
        fb_risk_level = "High"
    elif fb_risk_score >= 28:
        fb_risk_level = "Medium"
    else:
        fb_risk_level = "Low"

    # Relative Strength vs Nifty 50 & Sector Index
    nifty_1m = nifty_metrics["ret1m"] or 0.0
    nifty_3m = nifty_metrics["ret3m"] or 0.0
    sec_1m = (sector_metrics or nifty_metrics)["ret1m"] or 0.0
    sec_3m = (sector_metrics or nifty_metrics)["ret3m"] or 0.0

    rs_nifty_1m = ret_1m - nifty_1m
    rs_nifty_3m = ret_3m - nifty_3m
    rs_nifty = rs_nifty_1m * 0.45 + rs_nifty_3m * 0.55

    rs_sector_1m = ret_1m - sec_1m
    rs_sector_3m = ret_3m - sec_3m
    rs_sector = rs_sector_1m * 0.45 + rs_sector_3m * 0.55

    # Trend Quality Score (0-100)
    days_above_ema20 = sum(1 for i in range(max(0, n - 20), n) if closes[i] > ema20_s[i]) / min(20, n)
    r2_60 = calc_r_squared(closes[-60:]) if n >= 60 else calc_r_squared(closes)
    tq = 0
    if ema_align == "Full Bullish":
        tq += 32
    elif ema_align == "Bullish":
        tq += 22
    elif ema_align == "Mixed":
        tq += 10
    tq += min(25, max(0, (adx - 10) * 1.1))
    tq += days_above_ema20 * 23
    tq += (r2_60 * 20) if ret_3m > 0 else 0
    trend_quality = max(0, min(100, round(tq)))

    # Momentum Composite Score (0-100)
    rs_n_pts = max(0, min(30, 15 + rs_nifty * 0.9))
    rs_s_pts = max(0, min(20, 10 + rs_sector * 0.8))
    roc_pts = max(0, min(20, 8 + (ret_1m * 0.5 + ret_3m * 0.25)))
    vol_pts = max(0, min(15, (vol_expansion - 0.6) * 15))
    tq_pts = trend_quality * 0.15
    momentum_score = max(0, min(100, round(rs_n_pts + rs_s_pts + roc_pts + vol_pts + tq_pts)))

    # Scanner Opportunity Score (0-100)
    liq_pts = 15 if turnover_cr >= 200 else (12 if turnover_cr >= 50 else (8 if turnover_cr >= 15 else 3))
    scanner_score = max(0, min(100, round(
        momentum_score * 0.40 + trend_quality * 0.25 + bo_score * 0.20 + liq_pts
    )))

    # Technical Analysis Signal & Invalidation Level
    tech_pts = 0
    if rsi >= 55 and rsi <= 74:
        tech_pts += 2
    elif rsi > 74:
        tech_pts += 1
    elif rsi <= 42:
        tech_pts -= 2
    if macd_val > macd_sig:
        tech_pts += 2
    else:
        tech_pts -= 2
    if ltp > vwap:
        tech_pts += 1.5
    else:
        tech_pts -= 1.5
    if ema_align == "Full Bullish":
        tech_pts += 2.5
    elif ema_align == "Bullish":
        tech_pts += 1.5
    elif ema_align == "Full Bearish":
        tech_pts -= 2.5
    elif ema_align == "Bearish":
        tech_pts -= 1.5
    if st_dir == "Bullish":
        tech_pts += 2
    else:
        tech_pts -= 2

    if tech_pts >= 6:
        tech_signal = "Strong Bullish"
    elif tech_pts >= 2.5:
        tech_signal = "Bullish"
    elif tech_pts <= -6:
        tech_signal = "Strong Bearish"
    elif tech_pts <= -2.5:
        tech_signal = "Bearish"
    else:
        tech_signal = "Neutral"

    if tech_signal in ("Strong Bullish", "Bullish"):
        # Invalidation below tighter logical support
        inv_candidates = [x for x in [st_val, ema20 * 0.99, support_1] if x < ltp * 0.995]
        invalidation = max(inv_candidates) if inv_candidates else ltp - 1.5 * atr
        inv_reason = "Below Supertrend / 20 EMA support"
    elif tech_signal in ("Strong Bearish", "Bearish"):
        inv_candidates = [x for x in [st_val, ema20 * 1.01, resistance_1] if x > ltp * 1.005]
        invalidation = min(inv_candidates) if inv_candidates else ltp + 1.5 * atr
        inv_reason = "Above Supertrend / 20 EMA resistance"
    else:
        invalidation = support_1 if ltp >= ema20 else resistance_1
        inv_reason = "Range boundary break"

    # Trade Setup Calculation (Long-biased swing/positional setup)
    if bo_status in ("50D Confirmed Breakout", "20D Confirmed Breakout"):
        entry_low = round(max(ltp * 0.992, resistance_1 * 0.995), 2)
        entry_high = round(ltp * 1.008, 2)
        setup_type = "Breakout"
    elif bo_status == "Approaching Resistance":
        entry_low = round(resistance_1 * 1.001, 2)
        entry_high = round(resistance_1 * 1.012, 2)
        setup_type = "Pre-Breakout Trigger"
    elif tech_signal in ("Strong Bullish", "Bullish"):
        entry_low = round(max(ema20, ltp * 0.985), 2)
        entry_high = round(ltp * 1.005, 2)
        setup_type = "Trend Pullback"
    else:
        entry_low = round(ltp * 0.995, 2)
        entry_high = round(ltp * 1.005, 2)
        setup_type = "Watchlist Only"

    entry_mid = (entry_low + entry_high) / 2.0
    sl_struct = max(support_1 * 0.995, st_val * 0.995) if st_dir == "Bullish" else (entry_mid - 1.5 * atr)
    sl_atr = entry_mid - 1.6 * atr
    stop_loss = round(max(sl_atr, min(sl_struct, entry_mid - 0.8 * atr)), 2)
    if stop_loss >= entry_mid * 0.99:
        stop_loss = round(entry_mid * 0.96, 2)
    if stop_loss < entry_mid * 0.88:
        stop_loss = round(entry_mid * 0.92, 2)

    risk_per_share = max(entry_mid - stop_loss, 0.5)
    target_1 = round(entry_mid + risk_per_share * 1.5, 2)
    target_2 = round(entry_mid + risk_per_share * 2.5, 2)
    target_3 = round(entry_mid + risk_per_share * 3.8, 2)
    rr_ratio = safe_round((target_2 - entry_mid) / risk_per_share, 2)
    sl_pct = safe_round((entry_mid - stop_loss) / entry_mid * 100.0, 2)

    # Fundamental Scoring & Tailored Risk Factors
    f = fund_data or {}
    f_score = 50
    if f.get("revGrowth") is not None:
        f_score += 12 if f["revGrowth"] >= 15 else (6 if f["revGrowth"] >= 8 else (-6 if f["revGrowth"] < 0 else 0))
    if f.get("roe") is not None:
        f_score += 14 if f["roe"] >= 18 else (7 if f["roe"] >= 12 else (-6 if f["roe"] < 6 else 0))
    if f.get("opMargin") is not None:
        f_score += 10 if f["opMargin"] >= 20 else (5 if f["opMargin"] >= 12 else (-4 if f["opMargin"] < 5 else 0))
    if f.get("debtToEquity") is not None and sector not in ("Banking", "PSU Bank", "Financial Services"):
        f_score += 8 if f["debtToEquity"] <= 0.35 else (-8 if f["debtToEquity"] > 1.2 else 0)
    if f.get("fcfCr") is not None and sector not in ("Banking", "PSU Bank", "Financial Services"):
        f_score += 8 if f["fcfCr"] > 0 else -5
    if f.get("pe") is not None:
        f_score += 6 if 8 <= f["pe"] <= 28 else (-6 if f["pe"] > 65 else 0)
    f_score = max(10, min(98, round(f_score)))

    pe_v = f.get("pe")
    if pe_v is None:
        val_tag = "N/A"
    elif pe_v < 18:
        val_tag = "Value"
    elif pe_v <= 32:
        val_tag = "Fair"
    elif pe_v <= 55:
        val_tag = "Premium"
    else:
        val_tag = "Expensive"

    # Build Major Business Risks (data-driven + sector context)
    biz_risks = []
    if f.get("pe") is not None and f["pe"] > 50:
        biz_risks.append(f"Valuation stretch at {f['pe']}x P/E leaves limited margin of safety on earnings misses.")
    if f.get("debtToEquity") is not None and f["debtToEquity"] > 1.0 and sector not in ("Banking", "PSU Bank", "Financial Services"):
        biz_risks.append(f"Elevated leverage (Debt/Equity {f['debtToEquity']}x) increases interest-coverage sensitivity.")
    if f.get("revGrowth") is not None and f["revGrowth"] < 5:
        biz_risks.append(f"Muted top-line growth ({f['revGrowth']}% YoY) signals near-term demand or pricing headwinds.")
    if f.get("fcfCr") is not None and f["fcfCr"] < 0 and sector not in ("Banking", "PSU Bank", "Financial Services"):
        biz_risks.append(f"Negative Free Cash Flow (₹{f['fcfCr']} Cr) reflects heavy capex or working-capital intensity.")
    if f.get("opMargin") is not None and f["opMargin"] < 10 and sector not in ("Banking", "PSU Bank"):
        biz_risks.append(f"Thin operating margin ({f['opMargin']}%) increases vulnerability to raw-material or wage inflation.")
    biz_risks.append(SECTOR_RISKS.get(sector, "Macro cyclicality, regulatory shifts, and competitive margin pressure."))

    # Research Report Setup Ranking & Explicit No-Trade Reasons
    no_trade_reasons = []
    if tech_signal in ("Bearish", "Strong Bearish"):
        no_trade_reasons.append(f"Bearish technical structure ({tech_signal}; below key EMAs/Supertrend)")
    if st_dir == "Bearish":
        no_trade_reasons.append("Supertrend (10,3) remains bearish — avoid catching falling knives")
    if dist_ema20 > 8.5:
        no_trade_reasons.append(f"Overextended +{dist_ema20:.1f}% above 20 EMA — poor pullback risk/reward")
    if rsi > 76:
        no_trade_reasons.append(f"RSI overbought ({rsi:.1f}) — high mean-reversion risk")
    if fb_risk_level == "High" and bo_status in ("Unconfirmed Breakout", "20D Confirmed Breakout", "50D Confirmed Breakout"):
        no_trade_reasons.append(f"High false-breakout risk ({', '.join(false_bo_flags[:2])})")
    if turnover_cr < 15:
        no_trade_reasons.append(f"Low liquidity (₹{turnover_cr:.1f} Cr avg daily turnover) — slippage risk")
    if rs_nifty < -5 and tech_signal != "Strong Bullish":
        no_trade_reasons.append(f"Underperforming Nifty 50 (RS {rs_nifty:+.1f}%) — capital better deployed in leaders")
    if sl_pct > 8.5:
        no_trade_reasons.append(f"Wide structural stop-loss ({sl_pct:.1f}%) requires oversized risk budget")

    # Classify into Strong / Improving / Weakening / Laggard
    if (
        momentum_score >= 68
        and tech_signal in ("Strong Bullish", "Bullish")
        and st_dir == "Bullish"
        and rs_nifty > 1.5
        and fb_risk_level != "High"
        and dist_ema20 <= 9.0
    ):
        report_tier = "Strong"
    elif (
        (momentum_score >= 52 and (tech_signal in ("Bullish", "Strong Bullish", "Neutral")))
        or (rs_nifty_1m > 1.5 and ltp > ema20)
        or (bo_status == "Approaching Resistance")
    ):
        report_tier = "Improving"
    elif (
        (ltp > ema200 and (ltp < ema20 or tech_signal == "Neutral" or rs_nifty_1m < -1.0))
        or (ret_3m > 5 and ret_1m < -2)
    ):
        report_tier = "Weakening"
    else:
        report_tier = "Laggard"

    # Compact 60-day OHLCV for interactive charting on Page 4
    chart_bars = [
        [
            b["d"],
            round(b["o"], 2),
            round(b["h"], 2),
            round(b["l"], 2),
            round(b["c"], 2),
            int(b["v"]),
            round(ema20_s[i], 2),
            round(ema50_s[i], 2),
            round(vwap_s[i], 2),
            round(st_s[i], 2),
            int(st_dir_s[i]),
            round(rsi_s[i], 1),
            round(macd_hist_s[i], 2),
            round(vwma_s[i], 2),
            round(stoch_k_s[i], 1),
            round(stoch_d_s[i], 1),
        ]
        for i, b in enumerate(bars[-60:], start=max(0, n - 60))
    ]

    return {
        "symbol": symbol.replace(".NS", ""),
        "yahooSymbol": symbol,
        "name": name,
        "sector": sector,
        "price": safe_round(ltp, 2),
        "chg1d": safe_round(chg_1d, 2),
        "ret1w": safe_round(ret_1w, 2),
        "ret1m": safe_round(ret_1m, 2),
        "ret3m": safe_round(ret_3m, 2),
        "ret6m": safe_round(ret_6m, 2),
        "high52w": safe_round(high_52w, 2),
        "low52w": safe_round(low_52w, 2),
        "dist52wHigh": safe_round(dist_52w_high, 2),
        "volume": int(vol_today),
        "avgVol20": int(avg_vol_20),
        "rvol": safe_round(rvol, 2),
        "volExpansion": safe_round(vol_expansion, 2),
        "turnoverCr": safe_round(turnover_cr, 1),
        "todayTurnoverCr": safe_round(today_turnover_cr, 1),
        "liquidityTier": liquidity_tier,
        "ema20": safe_round(ema20, 2),
        "ema50": safe_round(ema50, 2),
        "ema200": safe_round(ema200, 2),
        "distEma20": safe_round(dist_ema20, 2),
        "emaAlign": ema_align,
        "rsi": safe_round(rsi, 1),
        "stochRsiK": safe_round(stoch_k, 1),
        "stochRsiD": safe_round(stoch_d, 1),
        "stochRsiState": stoch_state,
        "macd": safe_round(macd_val, 2),
        "macdSignal": safe_round(macd_sig, 2),
        "macdHist": safe_round(macd_hist, 2),
        "macdState": macd_state,
        "vwap": safe_round(vwap, 2),
        "vwapPct": safe_round(vwap_pct, 2),
        "vwma10": safe_round(vwma10, 2),
        "vwmaPct": safe_round(vwma_pct, 2),
        "supertrend": safe_round(st_val, 2),
        "supertrendDir": st_dir,
        "supertrendFlip": st_recent_flip,
        "atr": safe_round(atr, 2),
        "atrPct": safe_round(atr_pct, 2),
        "adx": safe_round(adx, 1),
        "support1": safe_round(support_1, 2),
        "support2": safe_round(support_2, 2),
        "resistance1": safe_round(resistance_1, 2),
        "resistance2": safe_round(resistance_2, 2),
        "distResPct": safe_round(dist_res_pct, 2),
        "upperWickPct": safe_round(upper_wick_pct, 1),
        "closePosPct": safe_round(close_pos_pct, 1),
        "boStatus": bo_status,
        "boScore": bo_score,
        "fbRiskScore": fb_risk_score,
        "fbRiskLevel": fb_risk_level,
        "fbFlags": false_bo_flags,
        "rsNifty": safe_round(rs_nifty, 2),
        "rsNifty1m": safe_round(rs_nifty_1m, 2),
        "rsNifty3m": safe_round(rs_nifty_3m, 2),
        "rsSector": safe_round(rs_sector, 2),
        "trendQuality": trend_quality,
        "momentumScore": momentum_score,
        "scannerScore": scanner_score,
        "techSignal": tech_signal,
        "invalidation": safe_round(invalidation, 2),
        "invalidationReason": inv_reason,
        "setupType": setup_type,
        "entryLow": entry_low,
        "entryHigh": entry_high,
        "stopLoss": stop_loss,
        "slPct": sl_pct,
        "target1": target_1,
        "target2": target_2,
        "target3": target_3,
        "rrRatio": rr_ratio,
        "reportTier": report_tier,
        "noTradeReasons": no_trade_reasons,
        "fundamentals": {
            "score": f_score,
            "valuationTag": val_tag,
            "marketCapCr": f.get("marketCapCr"),
            "pe": f.get("pe"),
            "fwdPe": f.get("fwdPe"),
            "pb": f.get("pb"),
            "evEbitda": f.get("evEbitda"),
            "divYield": f.get("divYield"),
            "revGrowth": f.get("revGrowth"),
            "earnGrowth": f.get("earnGrowth"),
            "opMargin": f.get("opMargin"),
            "netMargin": f.get("netMargin"),
            "roe": f.get("roe"),
            "roa": f.get("roa"),
            "debtToEquity": f.get("debtToEquity"),
            "totalDebtCr": f.get("totalDebtCr"),
            "totalCashCr": f.get("totalCashCr"),
            "ocfCr": f.get("ocfCr"),
            "fcfCr": f.get("fcfCr"),
            "revenueCr": f.get("revenueCr"),
            "targetMeanPrice": f.get("targetMeanPrice"),
            "analystRec": f.get("analystRec", ""),
            "industry": f.get("industry", ""),
            "summary": f.get("summary", ""),
            "quarters": f.get("quarters", []),
            "risks": biz_risks,
        },
        "history": chart_bars,
    }


def fetch_all_market_data(output_path=None):
    t0 = time.time()
    print("[1/3] Fetching Nifty 50 & 13 NSE Sector Indices...", flush=True)
    index_charts = {}
    items = list(SECTOR_INDICES.items())
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        fut_map = {
            ex.submit(
                fetch_yahoo_chart,
                sym,
                "1y",
                "1d",
                "query1.finance.yahoo.com" if idx % 2 == 0 else "query2.finance.yahoo.com",
            ): (name, sym)
            for idx, (name, sym) in enumerate(items)
        }
        for fut in concurrent.futures.as_completed(fut_map):
            name, sym = fut_map[fut]
            res = fut.result()
            if res and len(res["bars"]) >= 20:
                index_charts[name] = (sym, res)

    # Fallback to Moneycontrol for any missing sector indices (e.g., Financial Services, Nifty 50)
    for name, sym in SECTOR_INDICES.items():
        if name not in index_charts and name in MC_INDEX_FALLBACKS:
            mc_res = fetch_mc_index_chart(MC_INDEX_FALLBACKS[name], sym)
            if mc_res:
                index_charts[name] = (sym, mc_res)

    # Fetch extra benchmark indices (Midcap 100, BSE Sensex, India VIX)
    extra_index_charts = {}
    for name, sym in EXTRA_INDICES.items():
        mc_sym = MC_INDEX_FALLBACKS.get(name)
        res = fetch_mc_index_chart(mc_sym, sym) if mc_sym else None
        if not res:
            res = fetch_yahoo_chart(sym, "1y", "1d", "query1.finance.yahoo.com")
        if res and len(res["bars"]) >= 20:
            extra_index_charts[name] = (sym, res)

    nifty_sym, nifty_chart = index_charts["Nifty 50"]
    nifty_metrics = build_index_metrics("Nifty 50", nifty_sym, nifty_chart)
    sectors_map = {}
    for name, (sym, chart) in index_charts.items():
        if name == "Nifty 50":
            continue
        sectors_map[name] = build_index_metrics(name, sym, chart, nifty_metrics)

    extra_indices_list = [
        build_index_metrics(name, sym, chart, nifty_metrics)
        for name, (sym, chart) in extra_index_charts.items()
    ]

    print(f"      Loaded {len(index_charts)} sector indices + {len(extra_indices_list)} extra indices in {time.time() - t0:.1f}s", flush=True)
    print(f"[2/3] Fetching 1Y OHLCV for {len(NSE_UNIVERSE)} NSE 200 & F&O equities (Yahoo v8 + Moneycontrol fallback)...", flush=True)
    stock_charts = {}
    ex = concurrent.futures.ThreadPoolExecutor(max_workers=6)
    try:
        fut_map = {
            ex.submit(
                fetch_yahoo_chart,
                sym,
                "1y",
                "1d",
                "query1.finance.yahoo.com" if i % 2 == 0 else "query2.finance.yahoo.com",
            ): (sym, name, sec)
            for i, (sym, name, sec) in enumerate(NSE_UNIVERSE)
        }
        done_cnt = 0
        try:
            for fut in concurrent.futures.as_completed(fut_map, timeout=65):
                sym, name, sec = fut_map[fut]
                done_cnt += 1
                try:
                    res = fut.result(timeout=1)
                    if res and len(res["bars"]) >= 40:
                        stock_charts[sym] = res
                except Exception:
                    pass
                if done_cnt % 40 == 0:
                    print(f"      OHLCV progress: {done_cnt}/{len(NSE_UNIVERSE)} ({len(stock_charts)} ok, {time.time() - t0:.1f}s)", flush=True)
        except concurrent.futures.TimeoutError:
            print(f"      OHLCV batch timeout reached with {len(stock_charts)} stocks", flush=True)
    finally:
        ex.shutdown(wait=False, cancel_futures=True)

    # Fallback to Moneycontrol for any symbols missed by Yahoo
    missing = [(sym, name, sec) for sym, name, sec in NSE_UNIVERSE if sym not in stock_charts]
    if missing:
        ex2 = concurrent.futures.ThreadPoolExecutor(max_workers=4)
        try:
            fut_map = {
                ex2.submit(fetch_mc_stock_chart, sym.replace(".NS", "")): sym
                for sym, _, _ in missing
            }
            try:
                for fut in concurrent.futures.as_completed(fut_map, timeout=30):
                    sym = fut_map[fut]
                    try:
                        res = fut.result(timeout=1)
                        if res and len(res["bars"]) >= 40:
                            stock_charts[sym] = res
                    except Exception:
                        pass
            except concurrent.futures.TimeoutError:
                pass
        finally:
            ex2.shutdown(wait=False, cancel_futures=True)

    print(f"      Loaded OHLCV for {len(stock_charts)}/{len(NSE_UNIVERSE)} stocks in {time.time() - t0:.1f}s", flush=True)

    print("[3/3] Fetching latest quarterly fundamentals & valuations (Screener.in + Yahoo)...", flush=True)

    def fetch_screener_fundamentals(nse_sym):
        url_sym = urllib.parse.quote(nse_sym)
        body = ""
        for suffix in ("/consolidated/", "/"):
            url = f"https://www.screener.in/company/{url_sym}{suffix}"
            try:
                req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
                html_txt = urllib.request.urlopen(req, timeout=8).read().decode("utf-8", errors="ignore")
                if 'id="quarters"' in html_txt:
                    body = html_txt
                    break
            except Exception:
                continue
        if not body:
            return {}

        def parse_num(s):
            s = re.sub(r"[^0-9.\-]", "", s or "")
            try:
                return float(s) if s and s != "-" else None
            except Exception:
                return None

        ratios = {}
        for k, v in re.findall(
            r'<span class="name">\s*(.*?)\s*</span>\s*<span class="nowrap value">(.*?)</span>',
            body,
            re.S,
        ):
            key = re.sub(r"<[^>]+>", "", k).strip()
            val = re.sub(r"<[^>]+>|\s+", "", v).strip()
            ratios[key] = parse_num(val)

        def parse_sec(sec_id):
            m = re.search(rf'<section id="{sec_id}".*?<table.*?>(.*?)</table>', body, re.S)
            if not m:
                return [], {}
            tbl = m.group(1)
            hdrs = [
                re.sub(r"\s+", " ", html_lib.unescape(re.sub(r"<[^>]+>", "", th))).strip()
                for th in re.findall(r"<th[^>]*>(.*?)</th>", tbl, re.S)
            ]
            rows = {}
            for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", tbl, re.S):
                tds = [
                    re.sub(r"\s+", " ", html_lib.unescape(re.sub(r"<[^>]+>", "", td))).strip()
                    for td in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)
                ]
                if len(tds) > 1:
                    lbl = re.sub(r"\s*\+\s*$", "", tds[0]).strip()
                    rows[lbl] = [parse_num(x) for x in tds[1:]]
            return hdrs[1:], rows

        q_hdr, q_rows = parse_sec("quarters")
        bs_hdr, bs_rows = parse_sec("balance-sheet")
        cf_hdr, cf_rows = parse_sec("cash-flow")

        sales_row = q_rows.get("Sales") or q_rows.get("Revenue") or []
        np_row = q_rows.get("Net Profit") or []
        opm_row = q_rows.get("OPM %") or q_rows.get("Financing Margin %") or []
        op_row = q_rows.get("Operating Profit") or q_rows.get("Financing Profit") or []

        # Last 4 quarters chronologically
        quarters = []
        n_q = min(len(q_hdr), len(sales_row), len(np_row))
        start_q = max(0, n_q - 4)
        for i in range(start_q, n_q):
            quarters.append({
                "date": q_hdr[i],
                "revCr": safe_round(sales_row[i], 1),
                "niCr": safe_round(np_row[i], 1),
                "ebitCr": safe_round(op_row[i], 1) if i < len(op_row) else None,
            })

        # YoY growth (latest quarter vs 4 quarters ago)
        rev_growth = None
        if len(sales_row) >= 5 and sales_row[-1] is not None and sales_row[-5] and sales_row[-5] > 0:
            rev_growth = safe_round((sales_row[-1] - sales_row[-5]) / sales_row[-5] * 100.0, 1)
        earn_growth = None
        if len(np_row) >= 5 and np_row[-1] is not None and np_row[-5] and abs(np_row[-5]) > 1:
            earn_growth = safe_round((np_row[-1] - np_row[-5]) / abs(np_row[-5]) * 100.0, 1)

        ttm_rev = safe_round(sum(x for x in sales_row[-4:] if x is not None), 1) if len(sales_row) >= 4 else None
        ttm_np = safe_round(sum(x for x in np_row[-4:] if x is not None), 1) if len(np_row) >= 4 else None
        net_margin = safe_round((ttm_np / ttm_rev) * 100.0, 1) if (ttm_rev and ttm_rev > 0 and ttm_np is not None) else None
        op_margin = safe_round(opm_row[-1], 1) if opm_row and opm_row[-1] is not None else None

        debt = (bs_rows.get("Borrowings") or [None])[-1]
        reserves = (bs_rows.get("Reserves") or [None])[-1]
        eq_cap = (bs_rows.get("Equity Capital") or [None])[-1]
        net_worth = ((reserves or 0) + (eq_cap or 0)) if (reserves is not None or eq_cap is not None) else None
        de_ratio = safe_round(debt / net_worth, 2) if (debt is not None and net_worth and net_worth > 0) else None

        ocf = (cf_rows.get("Cash from Operating Activity") or [None])[-1]
        fcf = (cf_rows.get("Free Cash Flow") or [None])[-1]
        if fcf is None and ocf is not None:
            icf = (cf_rows.get("Cash from Investing Activity") or [None])[-1]
            if icf is not None:
                fcf = safe_round(ocf + icf, 1)

        cp = ratios.get("Current Price")
        bv = ratios.get("Book Value")
        pb = safe_round(cp / bv, 2) if (cp and bv and bv > 0) else None

        about_m = re.search(r'<div class="sub show-more-box about">(.*?)</div>', body, re.S)
        about = (
            re.sub(r"\s+", " ", html_lib.unescape(re.sub(r"<[^>]+>", "", about_m.group(1)))).strip()[:360]
            if about_m else ""
        )

        return {
            "marketCapCr": safe_round(ratios.get("Market Cap"), 1),
            "pe": safe_round(ratios.get("Stock P/E"), 2),
            "pb": pb,
            "divYield": safe_round(ratios.get("Dividend Yield"), 2),
            "roe": safe_round(ratios.get("ROE"), 1),
            "roa": safe_round(ratios.get("ROCE"), 1),  # ROCE displayed cleanly
            "revGrowth": rev_growth,
            "earnGrowth": earn_growth,
            "opMargin": op_margin,
            "netMargin": net_margin,
            "debtToEquity": de_ratio,
            "totalDebtCr": safe_round(debt, 1),
            "ocfCr": safe_round(ocf, 1),
            "fcfCr": safe_round(fcf, 1),
            "revenueCr": ttm_rev,
            "summary": about,
            "quarters": quarters,
        }

    stock_funds = {}
    opener, crumb = get_yahoo_session()
    if crumb:
        batch_vals = fetch_yahoo_batch_quotes(opener, crumb, list(stock_charts.keys()))
        for sym, bv in batch_vals.items():
            stock_funds[sym] = dict(bv)
        print(f"      Yahoo batch valuations loaded for {len(batch_vals)}/{len(stock_charts)} stocks ({time.time() - t0:.1f}s)", flush=True)

        ex3 = concurrent.futures.ThreadPoolExecutor(max_workers=5)
        try:
            fut_map = {
                ex3.submit(fetch_yahoo_fundamentals, opener, crumb, sym, idx): sym
                for idx, sym in enumerate(stock_charts.keys())
            }
            done_f = 0
            try:
                for fut in concurrent.futures.as_completed(fut_map, timeout=45):
                    sym = fut_map[fut]
                    done_f += 1
                    try:
                        deep = fut.result(timeout=1) or {}
                    except Exception:
                        deep = {}
                    if deep:
                        merged = dict(stock_funds.get(sym, {}))
                        for k, v in deep.items():
                            if v is not None and v != "" and v != []:
                                merged[k] = v
                        stock_funds[sym] = merged
                    if done_f % 45 == 0:
                        print(f"      Fundamentals progress: {done_f}/{len(stock_charts)} ({time.time() - t0:.1f}s)", flush=True)
            except concurrent.futures.TimeoutError:
                print(f"      Fundamentals timeout reached at {done_f}/{len(stock_charts)}", flush=True)
        finally:
            ex3.shutdown(wait=False, cancel_futures=True)

    # Fallback to Screener.in gently for up to 15 stocks missing deep fundamentals
    missing_f = [
        sym for sym in stock_charts.keys()
        if not stock_funds.get(sym) or stock_funds[sym].get("roe") is None
    ][:15]
    if missing_f:
        for sym in missing_f:
            sf = fetch_screener_fundamentals(sym.replace(".NS", ""))
            if sf:
                merged = dict(stock_funds.get(sym, {}))
                for k, v in sf.items():
                    if v is not None and v != "" and v != [] and merged.get(k) is None:
                        merged[k] = v
                stock_funds[sym] = merged
            time.sleep(0.2)

    deep_ok = sum(1 for v in stock_funds.values() if v.get("marketCapCr") is not None and (v.get("roe") is not None or v.get("pe") is not None))
    print(f"      Live fundamentals loaded for {deep_ok}/{len(stock_charts)} stocks ({time.time() - t0:.1f}s)", flush=True)

    stocks = []
    for sym, name, sec in NSE_UNIVERSE:
        if sym not in stock_charts:
            continue
        item = analyze_stock(
            sym,
            name,
            sec,
            stock_charts[sym],
            stock_funds.get(sym, {}),
            nifty_metrics,
            sectors_map.get(sec),
        )
        if item:
            stocks.append(item)

    # Sort stocks by scannerScore desc initially and assign momentumRank
    by_mom = sorted(stocks, key=lambda x: x["momentumScore"], reverse=True)
    for idx, s in enumerate(by_mom, start=1):
        s["momentumRank"] = idx

    stocks.sort(key=lambda x: x["scannerScore"], reverse=True)

    # Market breadth stats
    total = len(stocks) or 1
    adv = sum(1 for s in stocks if s["chg1d"] > 0)
    dec = sum(1 for s in stocks if s["chg1d"] < 0)
    above20 = sum(1 for s in stocks if s["price"] > s["ema20"])
    above50 = sum(1 for s in stocks if s["price"] > s["ema50"])
    above200 = sum(1 for s in stocks if s["price"] > s["ema200"])
    bull_sig = sum(1 for s in stocks if s["techSignal"] in ("Strong Bullish", "Bullish"))
    bear_sig = sum(1 for s in stocks if s["techSignal"] in ("Strong Bearish", "Bearish"))

    ist = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
    now_ist = datetime.datetime.now(ist)
    last_bar_date = nifty_chart["bars"][-1]["d"] if nifty_chart["bars"] else now_ist.strftime("%Y-%m-%d")

    # Market Regime Assessment
    pct_above50 = round(above50 / total * 100, 1)
    pct_above200 = round(above200 / total * 100, 1)
    if nifty_metrics["price"] > nifty_metrics["ema20"] and pct_above50 >= 55:
        regime = "Risk-On Uptrend"
        regime_note = "Nifty 50 above 20 EMA with broad participation; favor breakout & momentum longs with disciplined stops."
    elif nifty_metrics["price"] > nifty_metrics["ema200"] and pct_above50 >= 38:
        regime = "Selective / Rotational"
        regime_note = "Index in consolidation or pullback; stick strictly to high-RS sector leaders and avoid laggards or unconfirmed breakouts."
    else:
        regime = "Defensive / Risk-Off"
        regime_note = "Weak breadth and index pressure; reduce position sizing, tighten stops, and prioritize No-Trade discipline."

    sectors_list = sorted(sectors_map.values(), key=lambda x: x["rs1m"], reverse=True)

    payload = {
        "meta": {
            "fetchedAt": now_ist.strftime("%d %b %Y, %I:%M:%S %p IST"),
            "fetchedEpoch": int(time.time()),
            "lastTradingDate": last_bar_date,
            "stockCount": len(stocks),
            "source": "NSE Live Feed (Yahoo Finance OHLCV + Fundamentals)",
            "elapsedSec": round(time.time() - t0, 1),
        },
        "nifty50": nifty_metrics,
        "breadth": {
            "advances": adv,
            "declines": dec,
            "unchanged": len(stocks) - adv - dec,
            "pctAbove20": round(above20 / total * 100, 1),
            "pctAbove50": pct_above50,
            "pctAbove200": pct_above200,
            "bullishCount": bull_sig,
            "bearishCount": bear_sig,
            "neutralCount": len(stocks) - bull_sig - bear_sig,
            "regime": regime,
            "regimeNote": regime_note,
        },
        "sectors": sectors_list,
        "extraIndices": extra_indices_list,
        "stocks": stocks,
    }

    if output_path:
        should_write = True
        if os.path.exists(output_path) and len(stocks) < 80:
            try:
                with open(output_path, "r", encoding="utf-8") as fp:
                    prev_cnt = len(json.load(fp).get("stocks", []))
                if prev_cnt > len(stocks):
                    print(f"[WARN] Partial fetch ({len(stocks)} stocks < existing {prev_cnt}); keeping fuller snapshot.", flush=True)
                    should_write = False
            except Exception:
                pass
        if should_write:
            os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
            with open(output_path, "w", encoding="utf-8") as fp:
                json.dump(payload, fp, separators=(",", ":"))
            print(f"[DONE] Saved {len(stocks)} NSE stocks + {len(sectors_list)} sectors to {output_path} ({os.path.getsize(output_path)/1024:.1f} KB) in {time.time() - t0:.1f}s", flush=True)

    return payload


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "market_data.json")
    fetch_all_market_data(out)
