import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Activity,
  TrendingUp,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  Search,
  Layers,
  BarChart3,
  Calculator,
  ExternalLink,
  ArrowUpRight,
  ArrowDownRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pause,
  Play,
  X,
  Globe,
  Download,
  Tablet,
  Share2,
  Bookmark,
  FileText,
  Ban,
  SlidersHorizontal,
  Wifi,
  WifiOff,
  Upload,
  Image as ImageIcon,
  FileSpreadsheet,
  Sparkles,
  Check,
  Maximize2,
  Compass,
  Clock,
  CheckCircle
} from 'lucide-react';

// ============================================================================
// 1. DYNAMIC LIVE MARKET BASELINE & STORAGE KEYS (NO FIXED HISTORICAL DATE)
// ============================================================================

const STORAGE_KEYS = {
  SNAPSHOT: 'nse_terminal_live_snapshot_v4',
  SHEET_URL: 'nse_terminal_google_sheet_url_v4',
  SOURCE_MODE: 'nse_terminal_source_mode_v4',
  GITHUB_URL: 'nse_terminal_github_file_url_v4'
};

function getIstMarketClock() {
  const now = new Date();
  const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const istDate = new Date(istString);
  const day = istDate.getDay(); // 0 = Sun, 6 = Sat
  const mins = istDate.getHours() * 60 + istDate.getMinutes();
  const isWeekday = day >= 1 && day <= 5;
  const isLiveHours = isWeekday && mins >= 9 * 60 + 15 && mins <= 15 * 60 + 30;
  const dateBadge = now.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const timeBadge = now.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  return {
    isLiveHours,
    statusLabel: isLiveHours ? 'NSE LIVE SESSION' : 'NSE LATEST SESSION',
    dateBadge,
    timeBadge
  };
}

const INITIAL_INDICES = [
  {
    symbol: 'NIFTY_50',
    tvSymbol: 'NSE:NIFTY',
    gfSymbol: 'INDEXNSE:NIFTY_50',
    yfSymbol: '^NSEI',
    name: 'Nifty 50',
    ltp: 25698.90,
    prevClose: 25647.60,
    open: 25582.00,
    high: 25765.40,
    low: 25490.20,
    volume: 468400000,
    avgVolume: 310000000,
    rvol: 1.51,
    oiChgPct: 7.4,
    pcr: 1.04,
    maxPain: 25650,
    callWall: '25,800 CE',
    putWall: '25,500 PE',
    rsi: 54.6,
    macd: 'Bullish Reversal Cross',
    vwap: 25642.00,
    ema20: 25590.00,
    ema50: 25085.00,
    support: 25500.00,
    resistance: 25800.00,
    sectorTrend: 'Broad index breadth tracked dynamically across Banking, IT, Energy, Auto & Pharma constituents'
  },
  {
    symbol: 'BANKNIFTY',
    tvSymbol: 'NSE:BANKNIFTY',
    gfSymbol: 'INDEXNSE:NIFTY_BANK',
    yfSymbol: '^NSEBANK',
    name: 'Nifty Bank',
    ltp: 64920.40,
    prevClose: 63872.80,
    open: 63950.00,
    high: 65045.00,
    low: 63780.00,
    volume: 94600000,
    avgVolume: 54000000,
    rvol: 1.75,
    oiChgPct: 11.8,
    pcr: 1.28,
    maxPain: 64500,
    callWall: '65,500 CE',
    putWall: '64,000 PE',
    rsi: 64.2,
    macd: 'Bullish Expansion',
    vwap: 64480.00,
    ema20: 63520.00,
    ema50: 61840.00,
    support: 64000.00,
    resistance: 65500.00,
    sectorTrend: 'Heavyweight PSU & Private Banking leadership driving institutional options volume'
  },
  {
    symbol: 'FINNIFTY',
    tvSymbol: 'NSE:CNXFIN',
    gfSymbol: 'INDEXNSE:NIFTY_FIN_SERVICE',
    yfSymbol: '^CNXFIN',
    name: 'Nifty Fin Service',
    ltp: 28894.20,
    prevClose: 28710.50,
    open: 28740.00,
    high: 28960.00,
    low: 28620.00,
    volume: 41200000,
    avgVolume: 28000000,
    rvol: 1.47,
    oiChgPct: 6.4,
    pcr: 1.09,
    maxPain: 28800,
    callWall: '29,100 CE',
    putWall: '28,600 PE',
    rsi: 56.8,
    macd: 'Mild Bullish',
    vwap: 28810.00,
    ema20: 28620.00,
    ema50: 27980.00,
    support: 28600.00,
    resistance: 29100.00,
    sectorTrend: 'Tracks Private Banks, NBFCs, Housing Finance & Capital Market infrastructure'
  },
  {
    symbol: 'NIFTY_IT',
    tvSymbol: 'NSE:CNXIT',
    gfSymbol: 'INDEXNSE:NIFTY_IT',
    yfSymbol: '^CNXIT',
    name: 'Nifty IT',
    ltp: 32923.90,
    prevClose: 32297.30,
    open: 32380.00,
    high: 32995.00,
    low: 32310.00,
    volume: 51200000,
    avgVolume: 30000000,
    rvol: 1.71,
    oiChgPct: 9.6,
    pcr: 1.21,
    maxPain: 32700,
    callWall: '33,300 CE',
    putWall: '32,500 PE',
    rsi: 61.8,
    macd: 'Bullish Cross',
    vwap: 32690.00,
    ema20: 32610.00,
    ema50: 32180.00,
    support: 32500.00,
    resistance: 33300.00,
    sectorTrend: 'Large & midcap IT exporters led by HCLTECH, COFORGE, TCS, TECHM & INFY'
  },
  {
    symbol: 'NIFTY_PSU_BANK',
    tvSymbol: 'NSE:CNXPSUBANK',
    gfSymbol: 'INDEXNSE:NIFTY_PSU_BANK',
    yfSymbol: '^CNXPSUBANK',
    name: 'Nifty PSU Bank',
    ltp: 9596.70,
    prevClose: 9414.10,
    open: 9440.00,
    high: 9635.00,
    low: 9410.00,
    volume: 68400000,
    avgVolume: 34000000,
    rvol: 2.01,
    oiChgPct: 14.5,
    pcr: 1.35,
    maxPain: 9500,
    callWall: '9,750 CE',
    putWall: '9,400 PE',
    rsi: 67.5,
    macd: 'Bullish Expansion',
    vwap: 9518.00,
    ema20: 9360.00,
    ema50: 9040.00,
    support: 9400.00,
    resistance: 9750.00,
    sectorTrend: 'High-beta state-owned lenders showing strong relative volume & OI buildup'
  },
  {
    symbol: 'MIDCPNIFTY',
    tvSymbol: 'NSE:NIFTY_MID_CAP_100',
    gfSymbol: 'INDEXNSE:NIFTY_MIDCAP_100',
    yfSymbol: '^NSEMDCP100',
    name: 'Nifty Midcap 100',
    ltp: 73485.40,
    prevClose: 73610.20,
    open: 73580.00,
    high: 73740.00,
    low: 73190.00,
    volume: 212400000,
    avgVolume: 145000000,
    rvol: 1.46,
    oiChgPct: 5.2,
    pcr: 0.95,
    maxPain: 73500,
    callWall: '74,000 CE',
    putWall: '73,000 PE',
    rsi: 51.2,
    macd: 'Neutral Consolidation',
    vwap: 73495.00,
    ema20: 73120.00,
    ema50: 71450.00,
    support: 73000.00,
    resistance: 74000.00,
    sectorTrend: 'Selective stock-specific dispersion across midcap financials, IT & manufacturing'
  },
  {
    symbol: 'SENSEX',
    tvSymbol: 'BSE:SENSEX',
    gfSymbol: 'INDEXBOM:SENSEX',
    yfSymbol: '^BSESN',
    name: 'BSE Sensex',
    ltp: 83796.94,
    prevClose: 83363.45,
    open: 83410.00,
    high: 83945.00,
    low: 83180.00,
    volume: 16800000,
    avgVolume: 11800000,
    rvol: 1.42,
    oiChgPct: 6.9,
    pcr: 1.07,
    maxPain: 83700,
    callWall: '84,200 CE',
    putWall: '83,200 PE',
    rsi: 55.4,
    macd: 'Bullish Cross',
    vwap: 83610.00,
    ema20: 83490.00,
    ema50: 82380.00,
    support: 83200.00,
    resistance: 84200.00,
    sectorTrend: '30-stock benchmark tracking heavyweight banking, IT, energy & auto leaders'
  },
  {
    symbol: 'INDIAVIX',
    tvSymbol: 'NSE:INDIAVIX',
    gfSymbol: 'INDEXNSE:INDIA_VIX',
    yfSymbol: '^INDIAVIX',
    name: 'India VIX',
    ltp: 15.06,
    prevClose: 15.31,
    open: 15.85,
    high: 16.12,
    low: 14.92,
    volume: 0,
    avgVolume: 0,
    rvol: 1.12,
    oiChgPct: -4.8,
    pcr: 0.94,
    maxPain: 15.00,
    callWall: '16.50 VIX',
    putWall: '14.50 VIX',
    rsi: 42.8,
    macd: 'Volatility Regime Gauge',
    vwap: 15.28,
    ema20: 15.95,
    ema50: 16.10,
    support: 14.50,
    resistance: 16.50,
    sectorTrend: 'Implied volatility gauge — readings below 16.5 favor trend continuation setups'
  }
];

const INITIAL_UNIVERSE = [
  {
    symbol: 'BANKBARODA',
    name: 'Bank of Baroda',
    sector: 'PSU Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 2925,
    fnoBan: false,
    deliveryPct: 58.4,
    atrPct: 3.1,
    ltp: 291.25,
    prevClose: 277.12,
    dayHigh: 292.80,
    dayLow: 278.40,
    volume: 42850000,
    avgVolume: 16500000,
    rvol: 2.60,
    liquidityScore: 98,
    oiChgPct: 16.4,
    pcr: 1.38,
    oiBuildup: 'Long Buildup',
    adx: 36.4,
    supertrend: 'Bullish',
    resistance: 289.50,
    support: 281.00,
    vwap: 285.60,
    ema9: 284.90,
    ema21: 279.80,
    ema36: 275.20,
    rsi: 68.5,
    macd: 'Bullish Cross',
    rsNifty: 2.14,
    rsSector: 1.62,
    momentumScore: 96,
    volExpansionPct: 160,
    trendGrade: 'A+',
    invalidation: 280.50,
    falseBreakoutFlags: []
  },
  {
    symbol: 'BANKINDIA',
    name: 'Bank of India',
    sector: 'PSU Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Mid',
    lotSize: 4500,
    fnoBan: false,
    deliveryPct: 54.6,
    atrPct: 3.4,
    ltp: 169.97,
    prevClose: 162.03,
    volume: 36400000,
    rvol: 2.52,
    liquidityScore: 95,
    oiChgPct: 14.8,
    pcr: 1.34,
    oiBuildup: 'Long Buildup',
    adx: 35.1,
    supertrend: 'Bullish',
    resistance: 168.80,
    support: 163.50,
    vwap: 166.40,
    ema9: 166.00,
    ema21: 162.80,
    ema36: 159.40,
    rsi: 67.2,
    macd: 'Bullish Cross',
    rsNifty: 2.06,
    rsSector: 1.54,
    momentumScore: 94,
    volExpansionPct: 152,
    trendGrade: 'A+',
    invalidation: 163.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'RBLBANK',
    name: 'RBL Bank Limited',
    sector: 'Private Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Mid',
    lotSize: 2500,
    fnoBan: false,
    deliveryPct: 51.2,
    atrPct: 3.6,
    ltp: 405.95,
    prevClose: 387.36,
    volume: 28900000,
    rvol: 2.41,
    liquidityScore: 94,
    oiChgPct: 13.9,
    pcr: 1.31,
    oiBuildup: 'Long Buildup',
    adx: 34.2,
    supertrend: 'Bullish',
    resistance: 403.00,
    support: 391.00,
    vwap: 397.80,
    ema9: 397.10,
    ema21: 390.20,
    ema36: 383.50,
    rsi: 66.8,
    macd: 'Bullish Cross',
    rsNifty: 1.98,
    rsSector: 1.78,
    momentumScore: 93,
    volExpansionPct: 141,
    trendGrade: 'A+',
    invalidation: 390.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'HCLTECH',
    name: 'HCL Technologies Ltd',
    sector: 'IT',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 350,
    fnoBan: false,
    deliveryPct: 64.2,
    atrPct: 2.4,
    ltp: 1443.40,
    prevClose: 1389.22,
    volume: 11420000,
    rvol: 2.18,
    liquidityScore: 98,
    oiChgPct: 11.6,
    pcr: 1.29,
    oiBuildup: 'Long Buildup',
    adx: 33.6,
    supertrend: 'Bullish',
    resistance: 1438.00,
    support: 1405.00,
    vwap: 1421.50,
    ema9: 1419.80,
    ema21: 1398.00,
    ema36: 1380.00,
    rsi: 65.4,
    macd: 'Bullish Cross',
    rsNifty: 1.89,
    rsSector: 1.48,
    momentumScore: 92,
    volExpansionPct: 118,
    trendGrade: 'A+',
    invalidation: 1402.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'GLENMARK',
    name: 'Glenmark Pharmaceuticals',
    sector: 'Pharma & Healthcare',
    universe: ['FNO', 'N500'],
    capTier: 'Mid',
    lotSize: 375,
    fnoBan: false,
    deliveryPct: 57.9,
    atrPct: 2.7,
    ltp: 3047.20,
    prevClose: 2947.00,
    volume: 4120000,
    rvol: 1.96,
    liquidityScore: 93,
    oiChgPct: 9.8,
    pcr: 1.24,
    oiBuildup: 'Long Buildup',
    adx: 32.1,
    supertrend: 'Bullish',
    resistance: 3038.00,
    support: 2975.00,
    vwap: 3008.00,
    ema9: 3004.50,
    ema21: 2968.00,
    ema36: 2930.00,
    rsi: 64.1,
    macd: 'Bullish Cross',
    rsNifty: 1.76,
    rsSector: 1.84,
    momentumScore: 90,
    volExpansionPct: 96,
    trendGrade: 'A+',
    invalidation: 2970.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'KFINTECH',
    name: 'KFin Technologies Ltd',
    sector: 'Financials / NBFC',
    universe: ['FNO', 'N500'],
    capTier: 'Mid',
    lotSize: 500,
    fnoBan: false,
    deliveryPct: 55.4,
    atrPct: 2.9,
    ltp: 979.95,
    prevClose: 950.48,
    volume: 6480000,
    rvol: 1.92,
    liquidityScore: 92,
    oiChgPct: 10.4,
    pcr: 1.22,
    oiBuildup: 'Long Buildup',
    adx: 31.8,
    supertrend: 'Bullish',
    resistance: 976.00,
    support: 954.00,
    vwap: 966.80,
    ema9: 965.90,
    ema21: 953.50,
    ema36: 941.00,
    rsi: 63.6,
    macd: 'Bullish Cross',
    rsNifty: 1.71,
    rsSector: 1.82,
    momentumScore: 89,
    volExpansionPct: 92,
    trendGrade: 'A+',
    invalidation: 952.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'COFORGE',
    name: 'Coforge Limited',
    sector: 'IT',
    universe: ['FNO', 'N500'],
    capTier: 'Mid',
    lotSize: 150,
    fnoBan: false,
    deliveryPct: 56.8,
    atrPct: 2.6,
    ltp: 2135.00,
    prevClose: 2074.83,
    volume: 3940000,
    rvol: 1.88,
    liquidityScore: 93,
    oiChgPct: 9.2,
    pcr: 1.21,
    oiBuildup: 'Long Buildup',
    adx: 31.4,
    supertrend: 'Bullish',
    resistance: 2128.00,
    support: 2085.00,
    vwap: 2108.50,
    ema9: 2106.00,
    ema21: 2082.00,
    ema36: 2054.00,
    rsi: 62.9,
    macd: 'Bullish Cross',
    rsNifty: 1.68,
    rsSector: 1.32,
    momentumScore: 88,
    volExpansionPct: 88,
    trendGrade: 'A+',
    invalidation: 2080.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'PETRONET',
    name: 'Petronet LNG Limited',
    sector: 'Energy & Power',
    universe: ['FNO', 'N500'],
    capTier: 'Mid',
    lotSize: 1800,
    fnoBan: false,
    deliveryPct: 60.1,
    atrPct: 2.3,
    ltp: 343.75,
    prevClose: 334.06,
    volume: 14200000,
    rvol: 1.85,
    liquidityScore: 95,
    oiChgPct: 8.9,
    pcr: 1.20,
    oiBuildup: 'Long Buildup',
    adx: 30.6,
    supertrend: 'Bullish',
    resistance: 342.50,
    support: 335.00,
    vwap: 339.40,
    ema9: 339.00,
    ema21: 335.20,
    ema36: 331.00,
    rsi: 62.4,
    macd: 'Bullish Cross',
    rsNifty: 1.64,
    rsSector: 1.79,
    momentumScore: 87,
    volExpansionPct: 85,
    trendGrade: 'A',
    invalidation: 334.50,
    falseBreakoutFlags: []
  },
  {
    symbol: 'PNB',
    name: 'Punjab National Bank',
    sector: 'PSU Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 8000,
    fnoBan: false,
    deliveryPct: 53.9,
    atrPct: 2.8,
    ltp: 150.38,
    prevClose: 146.43,
    volume: 58400000,
    rvol: 1.94,
    liquidityScore: 98,
    oiChgPct: 11.2,
    pcr: 1.26,
    oiBuildup: 'Long Buildup',
    adx: 31.9,
    supertrend: 'Bullish',
    resistance: 149.80,
    support: 146.50,
    vwap: 148.50,
    ema9: 148.30,
    ema21: 146.40,
    ema36: 144.20,
    rsi: 63.8,
    macd: 'Bullish Cross',
    rsNifty: 1.66,
    rsSector: 1.28,
    momentumScore: 88,
    volExpansionPct: 94,
    trendGrade: 'A+',
    invalidation: 146.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'PNBHOUSING',
    name: 'PNB Housing Finance Ltd',
    sector: 'Financials / NBFC',
    universe: ['FNO', 'N500'],
    capTier: 'Small',
    lotSize: 650,
    fnoBan: false,
    deliveryPct: 54.2,
    atrPct: 2.7,
    ltp: 1171.00,
    prevClose: 1140.21,
    volume: 4280000,
    rvol: 1.79,
    liquidityScore: 90,
    oiChgPct: 8.4,
    pcr: 1.18,
    oiBuildup: 'Long Buildup',
    adx: 30.2,
    supertrend: 'Bullish',
    resistance: 1168.00,
    support: 1144.00,
    vwap: 1157.40,
    ema9: 1156.20,
    ema21: 1143.00,
    ema36: 1129.00,
    rsi: 61.9,
    macd: 'Bullish Cross',
    rsNifty: 1.61,
    rsSector: 1.72,
    momentumScore: 86,
    volExpansionPct: 79,
    trendGrade: 'A',
    invalidation: 1140.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'AXISBANK',
    name: 'Axis Bank Ltd',
    sector: 'Private Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 625,
    fnoBan: false,
    deliveryPct: 62.4,
    atrPct: 2.1,
    ltp: 1455.20,
    prevClose: 1418.32,
    volume: 16840000,
    rvol: 1.86,
    liquidityScore: 99,
    oiChgPct: 10.6,
    pcr: 1.25,
    oiBuildup: 'Long Buildup',
    adx: 32.4,
    supertrend: 'Bullish',
    resistance: 1450.00,
    support: 1424.00,
    vwap: 1438.40,
    ema9: 1437.20,
    ema21: 1422.00,
    ema36: 1406.50,
    rsi: 64.5,
    macd: 'Bullish Cross',
    rsNifty: 1.69,
    rsSector: 1.44,
    momentumScore: 89,
    volExpansionPct: 86,
    trendGrade: 'A+',
    invalidation: 1420.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'KOTAKBANK',
    name: 'Kotak Mahindra Bank Ltd',
    sector: 'Private Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 400,
    fnoBan: false,
    deliveryPct: 61.8,
    atrPct: 2.0,
    ltp: 532.00,
    prevClose: 519.53,
    volume: 19420000,
    rvol: 1.74,
    liquidityScore: 98,
    oiChgPct: 8.8,
    pcr: 1.21,
    oiBuildup: 'Long Buildup',
    adx: 30.8,
    supertrend: 'Bullish',
    resistance: 530.50,
    support: 521.00,
    vwap: 526.40,
    ema9: 525.90,
    ema21: 520.50,
    ema36: 514.80,
    rsi: 62.7,
    macd: 'Bullish Cross',
    rsNifty: 1.58,
    rsSector: 1.35,
    momentumScore: 86,
    volExpansionPct: 74,
    trendGrade: 'A',
    invalidation: 519.50,
    falseBreakoutFlags: []
  },
  {
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    sector: 'IT',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 175,
    fnoBan: false,
    deliveryPct: 65.1,
    atrPct: 1.8,
    ltp: 2568.00,
    prevClose: 2517.65,
    volume: 5420000,
    rvol: 1.62,
    liquidityScore: 99,
    oiChgPct: 7.4,
    pcr: 1.19,
    oiBuildup: 'Long Buildup',
    adx: 29.5,
    supertrend: 'Bullish',
    resistance: 2575.00,
    support: 2525.00,
    vwap: 2546.00,
    ema9: 2544.50,
    ema21: 2524.00,
    ema36: 2502.00,
    rsi: 60.8,
    macd: 'Bullish Cross',
    rsNifty: 1.52,
    rsSector: 1.12,
    momentumScore: 84,
    volExpansionPct: 62,
    trendGrade: 'A',
    invalidation: 2520.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'TECHM',
    name: 'Tech Mahindra Ltd',
    sector: 'IT',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 600,
    fnoBan: false,
    deliveryPct: 58.2,
    atrPct: 2.2,
    ltp: 920.80,
    prevClose: 902.75,
    volume: 7640000,
    rvol: 1.66,
    liquidityScore: 95,
    oiChgPct: 7.9,
    pcr: 1.18,
    oiBuildup: 'Long Buildup',
    adx: 29.8,
    supertrend: 'Bullish',
    resistance: 924.00,
    support: 905.00,
    vwap: 912.60,
    ema9: 912.00,
    ema21: 904.50,
    ema36: 896.00,
    rsi: 60.4,
    macd: 'Bullish Cross',
    rsNifty: 1.51,
    rsSector: 1.11,
    momentumScore: 84,
    volExpansionPct: 66,
    trendGrade: 'A',
    invalidation: 902.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'ICICIBANK',
    name: 'ICICI Bank Ltd',
    sector: 'Private Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 700,
    fnoBan: false,
    deliveryPct: 63.0,
    atrPct: 1.9,
    ltp: 1672.40,
    prevClose: 1649.31,
    volume: 18640000,
    rvol: 1.58,
    liquidityScore: 99,
    oiChgPct: 6.8,
    pcr: 1.17,
    oiBuildup: 'Long Buildup',
    adx: 29.2,
    supertrend: 'Bullish',
    resistance: 1680.00,
    support: 1650.00,
    vwap: 1662.20,
    ema9: 1661.00,
    ema21: 1650.50,
    ema36: 1638.00,
    rsi: 59.6,
    macd: 'Bullish Cross',
    rsNifty: 1.44,
    rsSector: 1.14,
    momentumScore: 82,
    volExpansionPct: 58,
    trendGrade: 'A',
    invalidation: 1646.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'INFY',
    name: 'Infosys Limited',
    sector: 'IT',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 400,
    fnoBan: false,
    deliveryPct: 62.6,
    atrPct: 1.8,
    ltp: 1178.10,
    prevClose: 1161.83,
    volume: 14920000,
    rvol: 1.52,
    liquidityScore: 99,
    oiChgPct: 6.1,
    pcr: 1.15,
    oiBuildup: 'Long Buildup',
    adx: 28.4,
    supertrend: 'Bullish',
    resistance: 1185.00,
    support: 1162.00,
    vwap: 1170.80,
    ema9: 1170.00,
    ema21: 1162.50,
    ema36: 1154.00,
    rsi: 58.9,
    macd: 'Bullish Cross',
    rsNifty: 1.41,
    rsSector: 1.04,
    momentumScore: 81,
    volExpansionPct: 52,
    trendGrade: 'A',
    invalidation: 1159.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'SBIN',
    name: 'State Bank of India',
    sector: 'PSU Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 750,
    fnoBan: false,
    deliveryPct: 60.4,
    atrPct: 1.9,
    ltp: 1136.50,
    prevClose: 1124.13,
    volume: 19450000,
    rvol: 1.49,
    liquidityScore: 99,
    oiChgPct: 6.5,
    pcr: 1.16,
    oiBuildup: 'Long Buildup',
    adx: 28.6,
    supertrend: 'Bullish',
    resistance: 1144.00,
    support: 1122.00,
    vwap: 1130.80,
    ema9: 1130.00,
    ema21: 1123.50,
    ema36: 1115.00,
    rsi: 58.2,
    macd: 'Bullish Cross',
    rsNifty: 1.38,
    rsSector: 0.96,
    momentumScore: 80,
    volExpansionPct: 49,
    trendGrade: 'A',
    invalidation: 1119.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'KAYNES',
    name: 'Kaynes Technology India',
    sector: 'Capital Goods / Defence',
    universe: ['FNO', 'N500'],
    capTier: 'Mid',
    lotSize: 100,
    fnoBan: false,
    deliveryPct: 34.2,
    atrPct: 4.8,
    ltp: 2719.30,
    prevClose: 2962.20,
    volume: 6840000,
    rvol: 2.84,
    liquidityScore: 92,
    oiChgPct: 17.8,
    pcr: 0.54,
    oiBuildup: 'Short Buildup',
    adx: 37.2,
    supertrend: 'Bearish',
    resistance: 2840.00,
    support: 2660.00,
    vwap: 2812.00,
    ema9: 2798.00,
    ema21: 2865.00,
    ema36: 2920.00,
    rsi: 31.4,
    macd: 'Bearish Cross',
    rsNifty: 0.48,
    rsSector: 0.54,
    momentumScore: 91,
    volExpansionPct: 184,
    trendGrade: 'A+',
    invalidation: 2835.00,
    falseBreakoutFlags: ['Heavy Short Buildup (-8.20%)']
  },
  {
    symbol: 'CUB',
    name: 'City Union Bank Ltd',
    sector: 'Private Banks',
    universe: ['FNO', 'N500'],
    capTier: 'Small',
    lotSize: 3000,
    fnoBan: false,
    deliveryPct: 38.6,
    atrPct: 3.7,
    ltp: 212.82,
    prevClose: 224.26,
    volume: 18420000,
    rvol: 2.36,
    liquidityScore: 91,
    oiChgPct: 13.4,
    pcr: 0.59,
    oiBuildup: 'Short Buildup',
    adx: 33.8,
    supertrend: 'Bearish',
    resistance: 219.50,
    support: 208.00,
    vwap: 217.60,
    ema9: 216.90,
    ema21: 220.40,
    ema36: 223.80,
    rsi: 34.8,
    macd: 'Bearish Cross',
    rsNifty: 0.56,
    rsSector: 0.51,
    momentumScore: 87,
    volExpansionPct: 136,
    trendGrade: 'A',
    invalidation: 219.00,
    falseBreakoutFlags: ['Divergent Breakdown vs Bank Peers']
  },
  {
    symbol: 'DIXON',
    name: 'Dixon Technologies (India)',
    sector: 'Consumer / FMCG',
    universe: ['FNO', 'N500'],
    capTier: 'Mid',
    lotSize: 50,
    fnoBan: false,
    deliveryPct: 41.4,
    atrPct: 3.3,
    ltp: 12618.00,
    prevClose: 13021.67,
    volume: 1420000,
    rvol: 1.98,
    liquidityScore: 93,
    oiChgPct: 11.2,
    pcr: 0.62,
    oiBuildup: 'Short Buildup',
    adx: 31.6,
    supertrend: 'Bearish',
    resistance: 12880.00,
    support: 12450.00,
    vwap: 12810.00,
    ema9: 12785.00,
    ema21: 12910.00,
    ema36: 13040.00,
    rsi: 37.2,
    macd: 'Bearish Cross',
    rsNifty: 0.63,
    rsSector: 0.68,
    momentumScore: 84,
    volExpansionPct: 98,
    trendGrade: 'A',
    invalidation: 12860.00,
    falseBreakoutFlags: ['Breakdown Below VWAP & 21 EMA']
  },
  {
    symbol: 'ULTRACEMCO',
    name: 'UltraTech Cement Ltd',
    sector: 'Metals & Chemicals',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 50,
    fnoBan: false,
    deliveryPct: 43.8,
    atrPct: 2.6,
    ltp: 11869.00,
    prevClose: 12223.48,
    volume: 980000,
    rvol: 1.82,
    liquidityScore: 94,
    oiChgPct: 9.6,
    pcr: 0.65,
    oiBuildup: 'Short Buildup',
    adx: 30.4,
    supertrend: 'Bearish',
    resistance: 12080.00,
    support: 11720.00,
    vwap: 12020.00,
    ema9: 11995.00,
    ema21: 12110.00,
    ema36: 12215.00,
    rsi: 38.6,
    macd: 'Bearish Cross',
    rsNifty: 0.66,
    rsSector: 0.71,
    momentumScore: 82,
    volExpansionPct: 82,
    trendGrade: 'A',
    invalidation: 12065.00,
    falseBreakoutFlags: ['Rate-Hike Supply Rejection']
  },
  {
    symbol: 'BAJFINANCE',
    name: 'Bajaj Finance Limited',
    sector: 'Financials / NBFC',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 750,
    fnoBan: false,
    deliveryPct: 44.2,
    atrPct: 2.7,
    ltp: 1060.50,
    prevClose: 1091.05,
    volume: 14850000,
    rvol: 1.89,
    liquidityScore: 98,
    oiChgPct: 12.4,
    pcr: 0.64,
    oiBuildup: 'Short Buildup',
    adx: 31.2,
    supertrend: 'Bearish',
    resistance: 1082.00,
    support: 1045.00,
    vwap: 1075.40,
    ema9: 1073.20,
    ema21: 1083.50,
    ema36: 1092.00,
    rsi: 38.1,
    macd: 'Bearish Cross',
    rsNifty: 0.65,
    rsSector: 0.62,
    momentumScore: 83,
    volExpansionPct: 89,
    trendGrade: 'A',
    invalidation: 1080.00,
    falseBreakoutFlags: ['RBI Rate-Hike NBFC Pressure']
  },
  {
    symbol: 'TRENT',
    name: 'Trent Limited',
    sector: 'Consumer / FMCG',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 100,
    fnoBan: false,
    deliveryPct: 45.6,
    atrPct: 2.8,
    ltp: 3363.20,
    prevClose: 3449.44,
    volume: 2460000,
    rvol: 1.71,
    liquidityScore: 95,
    oiChgPct: 8.8,
    pcr: 0.67,
    oiBuildup: 'Short Buildup',
    adx: 29.8,
    supertrend: 'Bearish',
    resistance: 3420.00,
    support: 3320.00,
    vwap: 3405.00,
    ema9: 3398.00,
    ema21: 3428.00,
    ema36: 3455.00,
    rsi: 39.4,
    macd: 'Bearish Cross',
    rsNifty: 0.68,
    rsSector: 0.72,
    momentumScore: 80,
    volExpansionPct: 71,
    trendGrade: 'B',
    invalidation: 3415.00,
    falseBreakoutFlags: ['Trading Below VWAP & 21 EMA']
  },
  {
    symbol: 'JINDALSTEL',
    name: 'Jindal Steel & Power Ltd',
    sector: 'Metals & Chemicals',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 625,
    fnoBan: false,
    deliveryPct: 46.1,
    atrPct: 2.6,
    ltp: 1101.10,
    prevClose: 1129.33,
    volume: 6940000,
    rvol: 1.68,
    liquidityScore: 94,
    oiChgPct: 8.5,
    pcr: 0.69,
    oiBuildup: 'Short Buildup',
    adx: 29.1,
    supertrend: 'Bearish',
    resistance: 1120.00,
    support: 1086.00,
    vwap: 1114.80,
    ema9: 1112.50,
    ema21: 1121.00,
    ema36: 1130.00,
    rsi: 40.2,
    macd: 'Bearish Cross',
    rsNifty: 0.69,
    rsSector: 0.75,
    momentumScore: 79,
    volExpansionPct: 68,
    trendGrade: 'B',
    invalidation: 1118.00,
    falseBreakoutFlags: ['Short Buildup Below VWAP']
  },
  {
    symbol: 'BEL',
    name: 'Bharat Electronics Ltd',
    sector: 'Capital Goods / Defence',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 1425,
    fnoBan: false,
    deliveryPct: 58.2,
    atrPct: 2.1,
    ltp: 418.40,
    prevClose: 414.20,
    volume: 15200000,
    rvol: 1.48,
    liquidityScore: 98,
    oiChgPct: 6.4,
    pcr: 1.15,
    oiBuildup: 'Long Buildup',
    adx: 28.9,
    supertrend: 'Bullish',
    resistance: 421.00,
    support: 411.00,
    vwap: 415.80,
    ema9: 415.20,
    ema21: 411.50,
    ema36: 407.00,
    rsi: 58.6,
    macd: 'Bullish Cross',
    rsNifty: 1.36,
    rsSector: 1.42,
    momentumScore: 81,
    volExpansionPct: 48,
    trendGrade: 'A',
    invalidation: 410.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'RELIANCE',
    name: 'Reliance Industries Ltd',
    sector: 'Energy & Power',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 500,
    fnoBan: false,
    deliveryPct: 61.4,
    atrPct: 1.5,
    ltp: 1408.50,
    prevClose: 1404.10,
    volume: 12400000,
    rvol: 1.24,
    liquidityScore: 99,
    oiChgPct: 3.1,
    pcr: 1.03,
    oiBuildup: 'Long Buildup',
    adx: 24.5,
    supertrend: 'Neutral',
    resistance: 1418.00,
    support: 1394.00,
    vwap: 1405.20,
    ema9: 1404.80,
    ema21: 1400.00,
    ema36: 1391.00,
    rsi: 53.4,
    macd: 'Neutral',
    rsNifty: 1.08,
    rsSector: 0.96,
    momentumScore: 67,
    volExpansionPct: 24,
    trendGrade: 'B',
    invalidation: 1392.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'TATAMOTORS',
    name: 'Tata Motors Limited',
    sector: 'Auto & EV',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 550,
    fnoBan: false,
    deliveryPct: 57.2,
    atrPct: 2.3,
    ltp: 814.60,
    prevClose: 801.40,
    dayHigh: 818.90,
    dayLow: 800.20,
    volume: 16400000,
    avgVolume: 10800000,
    rvol: 1.52,
    liquidityScore: 98,
    oiChgPct: 7.8,
    pcr: 1.19,
    oiBuildup: 'Long Buildup',
    adx: 29.4,
    supertrend: 'Bullish',
    resistance: 819.50,
    support: 801.00,
    vwap: 809.40,
    ema9: 808.50,
    ema21: 802.00,
    ema36: 793.50,
    rsi: 61.2,
    macd: 'Bullish Cross',
    rsNifty: 1.46,
    rsSector: 1.32,
    momentumScore: 84,
    volExpansionPct: 52,
    trendGrade: 'A',
    invalidation: 799.50,
    falseBreakoutFlags: []
  },
  {
    symbol: 'M&M',
    name: 'Mahindra & Mahindra Ltd',
    sector: 'Auto & EV',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 175,
    fnoBan: false,
    deliveryPct: 62.8,
    atrPct: 2.1,
    ltp: 3088.40,
    prevClose: 3032.10,
    dayHigh: 3102.00,
    dayLow: 3025.00,
    volume: 4280000,
    avgVolume: 2650000,
    rvol: 1.62,
    liquidityScore: 97,
    oiChgPct: 8.6,
    pcr: 1.24,
    oiBuildup: 'Long Buildup',
    adx: 31.6,
    supertrend: 'Bullish',
    resistance: 3095.00,
    support: 3025.00,
    vwap: 3064.50,
    ema9: 3061.00,
    ema21: 3028.00,
    ema36: 2985.00,
    rsi: 63.8,
    macd: 'Bullish Cross',
    rsNifty: 1.59,
    rsSector: 1.44,
    momentumScore: 87,
    volExpansionPct: 62,
    trendGrade: 'A+',
    invalidation: 3020.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'NTPC',
    name: 'NTPC Limited',
    sector: 'Energy & Power',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 1500,
    fnoBan: false,
    deliveryPct: 60.5,
    atrPct: 2.0,
    ltp: 368.40,
    prevClose: 361.80,
    dayHigh: 370.20,
    dayLow: 360.50,
    volume: 21400000,
    avgVolume: 13800000,
    rvol: 1.55,
    liquidityScore: 98,
    oiChgPct: 7.2,
    pcr: 1.18,
    oiBuildup: 'Long Buildup',
    adx: 28.8,
    supertrend: 'Bullish',
    resistance: 370.00,
    support: 360.00,
    vwap: 365.40,
    ema9: 364.80,
    ema21: 360.50,
    ema36: 355.00,
    rsi: 60.4,
    macd: 'Bullish Cross',
    rsNifty: 1.42,
    rsSector: 1.36,
    momentumScore: 82,
    volExpansionPct: 55,
    trendGrade: 'A',
    invalidation: 359.00,
    falseBreakoutFlags: []
  },
  {
    symbol: 'SUNPHARMA',
    name: 'Sun Pharmaceutical Ind',
    sector: 'Pharma & Healthcare',
    universe: ['FNO', 'N500'],
    capTier: 'Large',
    lotSize: 350,
    fnoBan: false,
    deliveryPct: 61.9,
    atrPct: 1.8,
    ltp: 1842.50,
    prevClose: 1814.20,
    dayHigh: 1849.00,
    dayLow: 1810.00,
    volume: 3920000,
    avgVolume: 2680000,
    rvol: 1.46,
    liquidityScore: 97,
    oiChgPct: 6.4,
    pcr: 1.17,
    oiBuildup: 'Long Buildup',
    adx: 28.5,
    supertrend: 'Bullish',
    resistance: 1848.00,
    support: 1810.00,
    vwap: 1830.40,
    ema9: 1829.00,
    ema21: 1815.00,
    ema36: 1798.00,
    rsi: 59.8,
    macd: 'Bullish Cross',
    rsNifty: 1.38,
    rsSector: 1.12,
    momentumScore: 81,
    volExpansionPct: 46,
    trendGrade: 'A',
    invalidation: 1806.00,
    falseBreakoutFlags: []
  }
];

const SECTORS = [
  'All Sectors',
  'PSU Banks',
  'Private Banks',
  'IT',
  'Pharma & Healthcare',
  'Financials / NBFC',
  'Energy & Power',
  'Auto & EV',
  'Capital Goods / Defence',
  'Metals & Chemicals',
  'Consumer / FMCG',
  'Realty',
  'Media & Digital'
];

const SORT_FIELDS = [
  { id: 'momentumScore', label: 'Momentum Score' },
  { id: 'chgPct', label: '% Change in Price' },
  { id: 'ltp', label: 'Price (LTP)' },
  { id: 'volume', label: 'Volume (Shares)' },
  { id: 'rvol', label: 'Relative Volume (RVOL)' },
  { id: 'oiChgPct', label: 'Open Interest (OI Chg %)' },
  { id: 'pcr', label: 'Put-Call Ratio (PCR)' },
  { id: 'rsNifty', label: 'RS vs Nifty 50' },
  { id: 'rsi', label: 'RSI (14)' },
  { id: 'atrPct', label: 'Volatility (ATR %)' }
];

const DEFAULT_GITHUB_DATA_URL =
  'https://raw.githubusercontent.com/arvinarora-ops/nse-alphadesk/main/market_data.json';
const GITHUB_PAGES_DATA_URL =
  'https://arvinarora-ops.github.io/nse-alphadesk/market_data.json';
const GITHUB_REPO_BLOB_URL =
  'https://github.com/arvinarora-ops/nse-alphadesk/blob/main/market_data.json';

const SECTOR_NAME_MAP = {
  'PSU Bank': 'PSU Banks',
  'PSU Banks': 'PSU Banks',
  Banking: 'Private Banks',
  'Private Banks': 'Private Banks',
  'Financial Services': 'Financials / NBFC',
  'Financials / NBFC': 'Financials / NBFC',
  IT: 'IT',
  Pharma: 'Pharma & Healthcare',
  'Pharma & Healthcare': 'Pharma & Healthcare',
  Energy: 'Energy & Power',
  'Energy & Power': 'Energy & Power',
  Auto: 'Auto & EV',
  'Auto & EV': 'Auto & EV',
  Infra: 'Capital Goods / Defence',
  'Capital Goods / Defence': 'Capital Goods / Defence',
  Metal: 'Metals & Chemicals',
  'Metals & Chemicals': 'Metals & Chemicals',
  FMCG: 'Consumer / FMCG',
  Consumption: 'Consumer / FMCG',
  'Consumer / FMCG': 'Consumer / FMCG',
  Realty: 'Realty',
  Media: 'Media & Digital',
  'Media & Digital': 'Media & Digital'
};

// Preserve curated F&O lot sizes, cap tiers, and universe tags by symbol
const STOCK_META_LOOKUP = INITIAL_UNIVERSE.reduce((acc, item) => {
  acc[item.symbol] = item;
  return acc;
}, {});

const SAMPLE_CSV_TEMPLATE = `Symbol,LTP,PrevClose,Volume,OI_Chg%,PCR
BANKBARODA,291.25,277.12,42850000,16.4,1.38
HCLTECH,1443.40,1389.22,11420000,11.6,1.29
AXISBANK,1455.20,1418.32,16840000,10.6,1.25
KAYNES,2719.30,2962.20,6840000,17.8,0.54`;

function normalizeGitHubFileUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return DEFAULT_GITHUB_DATA_URL;
  // Auto-convert github.com/<owner>/<repo>/blob/<branch>/<path> to raw.githubusercontent.com
  const blobMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
  if (blobMatch) {
    return `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}`;
  }
  return trimmed;
}

function appendCacheBuster(rawUrl) {
  try {
    const base = typeof window !== 'undefined' && window.location?.href ? window.location.href : 'https://example.com/';
    const u = new URL(rawUrl, base);
    u.searchParams.set('t', String(Date.now()));
    return u.toString();
  } catch {
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}t=${Date.now()}`;
  }
}

function roundToStrike(price, step) {
  if (!price || !step) return Math.round(price || 0);
  return Math.round(price / step) * step;
}

function normalizeGoogleSheetUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('output=csv') || trimmed.includes('format=csv')) return trimmed;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    const gidMatch = trimmed.match(/gid=(\d+)/);
    const gid = gidMatch ? gidMatch[1] : '0';
    return `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv&gid=${gid}`;
  }
  return trimmed;
}

function parseFlexibleCsvToQuotes(rawText) {
  const lines = (rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return {};
  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const splitRow = (row) => {
    const cells = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') inQ = !inQ;
      else if (ch === delimiter && !inQ) {
        cells.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  };

  const firstCells = splitRow(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCells.some((c) =>
    ['symbol', 'ticker', 'stock', 'ltp', 'price', 'close'].includes(c)
  );
  const startIdx = hasHeader ? 1 : 0;
  const symIdx = hasHeader
    ? Math.max(0, firstCells.findIndex((c) => ['symbol', 'ticker', 'stock', 'scrip'].includes(c)))
    : 0;
  const ltpIdx = hasHeader
    ? Math.max(1, firstCells.findIndex((c) => ['ltp', 'price', 'close', 'last', 'cmp'].includes(c)))
    : 1;
  const prevIdx = hasHeader
    ? firstCells.findIndex((c) => ['prevclose', 'prev_close', 'prev', 'previousclose'].includes(c))
    : 2;
  const volIdx = hasHeader
    ? firstCells.findIndex((c) => ['volume', 'vol', 'qty'].includes(c))
    : 3;
  const oiIdx = hasHeader
    ? firstCells.findIndex((c) => ['oi%', 'oi_chg%', 'oichg', 'oi'].includes(c))
    : 4;
  const pcrIdx = hasHeader
    ? firstCells.findIndex((c) => ['pcr', 'putcall'].includes(c))
    : 5;

  const cleanNum = (val) => {
    if (val === undefined || val === null || val === '') return NaN;
    return parseFloat(String(val).replace(/[₹,%+\s,]/g, ''));
  };

  const quotes = {};
  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    const rawSym = (cols[symIdx] || '')
      .replace(/^NSE:/i, '')
      .replace(/^INDEXNSE:/i, '')
      .replace(/\.NS$/i, '')
      .toUpperCase()
      .trim();
    const ltp = cleanNum(cols[ltpIdx]);
    if (rawSym && !isNaN(ltp) && ltp > 0) {
      quotes[rawSym] = {
        ltp,
        prevClose: prevIdx >= 0 ? cleanNum(cols[prevIdx]) : NaN,
        volume: volIdx >= 0 ? cleanNum(cols[volIdx]) : NaN,
        oiChgPct: oiIdx >= 0 ? cleanNum(cols[oiIdx]) : NaN,
        pcr: pcrIdx >= 0 ? cleanNum(cols[pcrIdx]) : NaN
      };
    }
  }
  return quotes;
}

// Technical indicator helpers computed from real OHLCV candle arrays
function computeEmaSeries(values, period) {
  if (!values || values.length === 0) return 0;
  const k = 2 / (period + 1);
  let ema = values[0];
  for (let i = 1; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
  }
  return ema;
}

function computeRsi14(closes) {
  if (!closes || closes.length < 3) return 55;
  const lookback = Math.min(14, closes.length - 1);
  let gains = 0;
  let losses = 0;
  for (let i = closes.length - lookback; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  if (losses === 0) return 78;
  const rs = gains / losses;
  return 100 - 100 / (1 + rs);
}

function computeAtrPct14(highs, lows, closes) {
  if (!closes || closes.length < 3) return 2.2;
  const lookback = Math.min(14, closes.length - 1);
  let trSum = 0;
  for (let i = closes.length - lookback; i < closes.length; i++) {
    const h = highs[i] ?? closes[i];
    const l = lows[i] ?? closes[i];
    const prevC = closes[i - 1] ?? closes[i];
    const tr = Math.max(h - l, Math.abs(h - prevC), Math.abs(l - prevC));
    trSum += tr;
  }
  const atr = trSum / lookback;
  const lastClose = closes[closes.length - 1] || 1;
  return (atr / lastClose) * 100;
}

function fetchWithTimeout(url, ms = 10000) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return fetch(url, { signal: AbortSignal.timeout(ms), cache: 'no-store' });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { signal: controller.signal, cache: 'no-store' }).finally(() =>
    clearTimeout(timer)
  );
}

// Transform arvinarora-ops/nse-alphadesk market_data.json into full live dashboard state
function transformGitHubMarketData(payload) {
  if (!payload || !Array.isArray(payload.stocks) || payload.stocks.length === 0) {
    return null;
  }

  const mappedStocks = payload.stocks
    .filter((item) => item && item.symbol && Number(item.price) > 0)
    .map((item) => {
      const sym = String(item.symbol).replace(/\.NS$/i, '').toUpperCase();
      const meta = STOCK_META_LOOKUP[sym];
      const history = Array.isArray(item.history) ? item.history : [];
      const closes = history.map((b) => Number(b?.[4])).filter((v) => Number.isFinite(v) && v > 0);
      const latestBar = history.length > 0 ? history[history.length - 1] : null;
      const prevBar = history.length > 1 ? history[history.length - 2] : null;

      const ltp = Number(Number(item.price).toFixed(2));
      const chg1d = Number(item.chg1d ?? 0);
      const prevClose =
        prevBar && Number(prevBar[4]) > 0
          ? Number(Number(prevBar[4]).toFixed(2))
          : Number((ltp / (1 + chg1d / 100 || 1)).toFixed(2));
      const dayHigh =
        latestBar && Number(latestBar[2]) > 0 ? Number(Number(latestBar[2]).toFixed(2)) : ltp;
      const dayLow =
        latestBar && Number(latestBar[3]) > 0 ? Number(Number(latestBar[3]).toFixed(2)) : ltp;

      const ema9 =
        closes.length >= 9
          ? Number(computeEmaSeries(closes, 9).toFixed(2))
          : Number((item.ema20 ? (ltp + Number(item.ema20)) / 2 : ltp * 0.996).toFixed(2));
      const ema21 =
        closes.length >= 21
          ? Number(computeEmaSeries(closes, 21).toFixed(2))
          : Number((item.ema20 ?? ltp * 0.99).toFixed(2));
      const ema36 =
        closes.length >= 36
          ? Number(computeEmaSeries(closes, 36).toFixed(2))
          : Number((item.ema50 ?? ltp * 0.98).toFixed(2));

      const volume = Number(item.volume || 0);
      const avgVolume = Number(item.avgVol20 || 0) || Math.round(volume / (Number(item.rvol) || 1));
      const rvol = Number(Number(item.rvol || 1).toFixed(2));
      const rsi = Number(Number(item.rsi ?? 50).toFixed(1));
      const adx = Number(Number(item.adx ?? 22).toFixed(1));
      const atrPct = Number(Number(item.atrPct ?? 2.2).toFixed(2));
      const vwap = Number(Number(item.vwap ?? ((dayHigh + dayLow + ltp) / 3)).toFixed(2));
      const resistance = Number(Number(item.resistance1 ?? ltp * 1.02).toFixed(2));
      const support = Number(Number(item.support1 ?? ltp * 0.975).toFixed(2));
      const invalidation = Number(Number(item.invalidation ?? support).toFixed(2));

      const macdState = String(item.macdState || '').toLowerCase();
      const macd = macdState.includes('bull')
        ? 'Bullish Cross'
        : macdState.includes('bear')
        ? 'Bearish Cross'
        : 'Neutral';

      const supertrendDir = String(item.supertrendDir || '');
      const supertrend = supertrendDir === 'Bullish' || supertrendDir === 'Bearish'
        ? supertrendDir
        : ltp >= ema21
        ? 'Bullish'
        : 'Bearish';

      // Convert relative alpha % (rsNifty / rsSector) into the screener's 1.0-centered RS ratio
      const rsNifty = Number(
        Math.max(0.3, Math.min(2.8, 1 + Number(item.rsNifty ?? 0) / 14)).toFixed(2)
      );
      const rsSector = Number(
        Math.max(0.3, Math.min(2.8, 1 + Number(item.rsSector ?? 0) / 14)).toFixed(2)
      );

      const momentumScore = Math.round(
        Math.max(15, Math.min(99, Number(item.momentumScore ?? item.scannerScore ?? 55)))
      );
      const trendGrade =
        momentumScore >= 85 ? 'A+' : momentumScore >= 72 ? 'A' : momentumScore >= 58 ? 'B' : 'C';

      const mcapCr = Number(item.fundamentals?.marketCapCr || 0);
      const capTier =
        meta?.capTier || (mcapCr >= 50000 ? 'Large' : mcapCr >= 15000 ? 'Mid' : 'Small');
      const lotSize = meta?.lotSize || Math.max(25, Math.round(550000 / Math.max(ltp, 50) / 25) * 25);
      const turnoverCr = Number(item.turnoverCr || 0);
      const liquidityScore =
        meta?.liquidityScore ||
        Math.min(99, Math.max(72, Math.round(74 + Math.min(25, Math.log10(Math.max(turnoverCr, 10)) * 9))));

      // Derive OI buildup regime & flow proxies dynamically from live price + RVOL + RSI
      const oiBuildup =
        chg1d >= 0
          ? rvol >= 1.05
            ? 'Long Buildup'
            : 'Short Covering'
          : rvol >= 1.05
          ? 'Short Buildup'
          : 'Long Unwinding';
      const oiChgPct = Number(
        Math.max(-18, Math.min(24, (rvol - 0.85) * 8 + Math.abs(chg1d) * 1.4)).toFixed(1)
      );
      const pcr = Number(
        Math.max(0.45, Math.min(1.65, 0.92 + (rsi - 50) * 0.014 + chg1d * 0.03)).toFixed(2)
      );

      const mappedSector = meta?.sector || SECTOR_NAME_MAP[item.sector] || item.sector || 'Financials / NBFC';

      return {
        symbol: sym,
        name: item.name || meta?.name || sym,
        sector: mappedSector,
        universe: meta?.universe || ['FNO', 'N500'],
        capTier,
        lotSize,
        fnoBan: meta?.fnoBan ?? false,
        deliveryPct: meta?.deliveryPct ?? Number(Math.min(72, Math.max(38, 48 + Math.max(0, rsi - 45) * 0.35)).toFixed(1)),
        atrPct,
        ltp,
        prevClose,
        dayHigh,
        dayLow,
        volume,
        avgVolume,
        rvol,
        liquidityScore,
        oiChgPct,
        pcr,
        oiBuildup,
        adx,
        supertrend,
        resistance,
        support,
        vwap,
        ema9,
        ema21,
        ema36,
        rsi,
        macd,
        rsNifty,
        rsSector,
        momentumScore,
        volExpansionPct: Math.round((rvol - 1) * 100),
        trendGrade,
        invalidation,
        falseBreakoutFlags: Array.isArray(item.fbFlags) ? item.fbFlags : []
      };
    });

  // Build index lookup from nifty50, sectors, and extraIndices in market_data.json
  const idxPool = [
    payload.nifty50,
    ...(Array.isArray(payload.sectors) ? payload.sectors : []),
    ...(Array.isArray(payload.extraIndices) ? payload.extraIndices : [])
  ].filter(Boolean);

  const byKey = {};
  idxPool.forEach((entry) => {
    if (entry.symbol) byKey[String(entry.symbol).toUpperCase()] = entry;
    if (entry.name) byKey[String(entry.name).toLowerCase()] = entry;
  });

  const indexAliases = {
    NIFTY_50: ['^NSEI', 'nifty 50'],
    BANKNIFTY: ['^NSEBANK', 'banking'],
    FINNIFTY: ['^CNXFIN', 'financial services'],
    NIFTY_IT: ['^CNXIT', 'it'],
    NIFTY_PSU_BANK: ['^CNXPSUBANK', 'psu bank'],
    MIDCPNIFTY: ['^NSEMDCP100', 'midcap 100'],
    SENSEX: ['^BSESN', 'bse sensex'],
    INDIAVIX: ['^INDIAVIX', 'india vix']
  };

  const strikeSteps = {
    NIFTY_50: 50,
    BANKNIFTY: 100,
    FINNIFTY: 50,
    NIFTY_IT: 100,
    NIFTY_PSU_BANK: 50,
    MIDCPNIFTY: 100,
    SENSEX: 100,
    INDIAVIX: 0.5
  };

  const mappedIndices = INITIAL_INDICES.map((baseIdx) => {
    const keys = indexAliases[baseIdx.symbol] || [baseIdx.yfSymbol];
    let src = null;
    for (const k of keys) {
      if (byKey[k] || byKey[k.toUpperCase()] || byKey[k.toLowerCase()]) {
        src = byKey[k] || byKey[k.toUpperCase()] || byKey[k.toLowerCase()];
        break;
      }
    }
    if (!src || !Number(src.price)) return baseIdx;

    const ltp = Number(Number(src.price).toFixed(2));
    const chg1d = Number(src.chg1d ?? 0);
    const prevClose =
      Number(src.prevClose) > 0
        ? Number(Number(src.prevClose).toFixed(2))
        : Number((ltp / (1 + chg1d / 100 || 1)).toFixed(2));
    const open = Number(src.open) > 0 ? Number(Number(src.open).toFixed(2)) : prevClose;
    const high = Number(src.high) > 0 ? Number(Number(src.high).toFixed(2)) : Math.max(ltp, prevClose);
    const low = Number(src.low) > 0 ? Number(Number(src.low).toFixed(2)) : Math.min(ltp, prevClose);
    const volume = Number(src.volume || 0) > 0 ? Number(src.volume) : baseIdx.volume;
    const avgVolume = Number(src.avgVolume || 0) > 0 ? Number(src.avgVolume) : baseIdx.avgVolume;
    const rvol = Number(src.rvol) > 0 ? Number(Number(src.rvol).toFixed(2)) : baseIdx.rvol;
    const ema20 = Number(src.ema20) > 0 ? Number(Number(src.ema20).toFixed(2)) : baseIdx.ema20;
    const ema50 = Number(src.ema50) > 0 ? Number(Number(src.ema50).toFixed(2)) : baseIdx.ema50;
    const rsi = Number(src.rsi) > 0 ? Number(Number(src.rsi).toFixed(1)) : baseIdx.rsi;
    const vwap =
      Number(src.vwap) > 0
        ? Number(Number(src.vwap).toFixed(2))
        : Number(((high + low + ltp) / 3).toFixed(2));
    const support =
      Number(src.support) > 0 ? Number(Number(src.support).toFixed(2)) : Number((ltp * 0.985).toFixed(2));
    const resistance =
      Number(src.resistance) > 0 ? Number(Number(src.resistance).toFixed(2)) : Number((ltp * 1.015).toFixed(2));

    const isVix = baseIdx.symbol === 'INDIAVIX';
    const step = strikeSteps[baseIdx.symbol] || 50;
    const maxPain = isVix ? Number(ltp.toFixed(2)) : roundToStrike(ltp, step);
    const callStrike = isVix ? (ltp + 1.5).toFixed(2) : formatINR(roundToStrike(Math.max(resistance, ltp * 1.012), step), 0);
    const putStrike = isVix ? Math.max(10, ltp - 1.5).toFixed(2) : formatINR(roundToStrike(Math.min(support, ltp * 0.988), step), 0);

    const oiChgPct = isVix
      ? Number((chg1d * 2.2).toFixed(1))
      : Number(Math.max(-15, Math.min(20, (rvol - 0.8) * 6 + chg1d * 2.5)).toFixed(1));
    const pcr = isVix
      ? Number(Math.max(0.6, Math.min(1.4, 1.05 - (ltp - 15) * 0.04)).toFixed(2))
      : Number(Math.max(0.65, Math.min(1.55, 0.95 + (rsi - 50) * 0.015 + chg1d * 0.04)).toFixed(2));

    const macd = isVix
      ? 'Volatility Regime Gauge'
      : src.trend === 'Bullish'
      ? rsi >= 62
        ? 'Bullish Expansion'
        : 'Bullish Cross'
      : src.trend === 'Bearish'
      ? 'Bearish Pressure'
      : 'Neutral Consolidation';

    return {
      ...baseIdx,
      ltp,
      prevClose,
      open,
      high,
      low,
      volume,
      avgVolume,
      rvol,
      oiChgPct,
      pcr,
      maxPain,
      callWall: isVix ? `${callStrike} VIX` : `${callStrike} CE`,
      putWall: isVix ? `${putStrike} VIX` : `${putStrike} PE`,
      rsi,
      macd,
      vwap,
      ema20,
      ema50,
      support,
      resistance
    };
  });

  return {
    meta: payload.meta || {},
    breadth: payload.breadth || null,
    indices: mappedIndices,
    stocks: mappedStocks
  };
}

// ============================================================================
// 2. ANALYTICAL ENGINE (DYNAMICALLY RECALCULATES LEVELS & METRICS ON TICK)
// ============================================================================

function enrichStock(stock, relaxedMode = false, niftyChgPct = 0) {
  const chg = stock.ltp - stock.prevClose;
  const chgPct = stock.prevClose > 0 ? (chg / stock.prevClose) * 100 : 0;
  const distToBreakoutPct = stock.ltp > 0 ? ((stock.resistance - stock.ltp) / stock.ltp) * 100 : 0;
  const vwapDiffPct = stock.vwap > 0 ? ((stock.ltp - stock.vwap) / stock.vwap) * 100 : 0;

  // Dynamic RS vs Nifty 50 updated with live relative performance
  const baseRs = stock.rsNifty || 1.0;
  const relSpread = (chgPct - niftyChgPct) * 0.08;
  const dynamicRsNifty = Number(Math.max(0.25, Math.min(3.5, baseRs + relSpread)).toFixed(2));

  const bullishEmaStack = stock.ltp > stock.ema9 && stock.ema9 > stock.ema21 && stock.ema21 > stock.ema36;
  const bearishEmaStack = stock.ltp < stock.ema9 && stock.ema9 < stock.ema21 && stock.ema21 < stock.ema36;
  const emaAlignment = bullishEmaStack
    ? '9 > 21 > 36 (Bull Stack)'
    : bearishEmaStack
    ? '9 < 21 < 36 (Bear Stack)'
    : stock.ltp > stock.ema21
    ? 'Above 21 EMA'
    : 'Below 21 EMA';

  const minBreakoutRvol = relaxedMode ? 1.05 : 1.25;
  const maxRsiCap = relaxedMode ? 78 : 75;
  const minRvolThreshold = relaxedMode ? 1.05 : 1.2;

  const hasHardFalseFlag = !relaxedMode && stock.falseBreakoutFlags && stock.falseBreakoutFlags.length > 0;

  let breakoutSignal = 'CONSOLIDATING';
  if (hasHardFalseFlag && stock.ltp >= stock.resistance * 0.995) {
    breakoutSignal = 'FALSE BREAKOUT RISK';
  } else if (stock.ltp >= stock.resistance && stock.rvol >= minBreakoutRvol && stock.rsi <= maxRsiCap) {
    breakoutSignal = 'CONFIRMED BREAKOUT';
  } else if (distToBreakoutPct > 0 && distToBreakoutPct <= (relaxedMode ? 2.2 : 1.8) && stock.rvol >= 1.1) {
    breakoutSignal = 'APPROACHING RESISTANCE';
  } else if (stock.rsi > maxRsiCap) {
    breakoutSignal = 'FALSE BREAKOUT RISK';
  }

  let overallSignal = 'NEUTRAL';
  if (stock.ltp >= stock.vwap && stock.rsi >= 52 && stock.ltp >= stock.ema21) {
    overallSignal = 'BULLISH';
  } else if (stock.ltp < stock.vwap && stock.rsi <= 46 && (stock.macd === 'Bearish Cross' || bearishEmaStack)) {
    overallSignal = 'BEARISH';
  }

  const isEligible =
    !stock.fnoBan &&
    stock.rvol >= minRvolThreshold &&
    ((overallSignal === 'BULLISH' && stock.rsi <= maxRsiCap) ||
      (overallSignal === 'BEARISH' && stock.rsi >= 26));

  // Dynamic invalidation & R:R levels anchored to live LTP, ATR%, and structural S/R
  const atrPoints = stock.ltp * ((stock.atrPct || 2.2) / 100);
  const isLong = overallSignal === 'BULLISH';
  const dynamicInvalidation = isLong
    ? Number(Math.min(stock.invalidation, stock.ltp - atrPoints * 0.65).toFixed(2))
    : Number(Math.max(stock.invalidation, stock.ltp + atrPoints * 0.65).toFixed(2));
  const effectiveStop =
    Math.abs(stock.ltp - dynamicInvalidation) >= stock.ltp * 0.008
      ? dynamicInvalidation
      : Number((stock.ltp * (isLong ? 0.986 : 1.014)).toFixed(2));

  const riskPts = Math.max(Math.abs(stock.ltp - effectiveStop), stock.ltp * 0.011);
  const entryLow = isEligible ? Number((stock.ltp * (isLong ? 0.997 : 0.998)).toFixed(2)) : null;
  const entryHigh = isEligible ? Number((stock.ltp * (isLong ? 1.002 : 1.003)).toFixed(2)) : null;
  const target1 = isEligible
    ? Number((stock.ltp + (isLong ? riskPts * 2 : -riskPts * 2)).toFixed(2))
    : null;
  const target2 = isEligible
    ? Number((stock.ltp + (isLong ? riskPts * 3 : -riskPts * 3)).toFixed(2))
    : null;

  const tradingViewUrl = `https://in.tradingview.com/chart/?symbol=NSE%3A${encodeURIComponent(stock.symbol)}`;
  const googleFinanceUrl = `https://www.google.com/finance/quote/${encodeURIComponent(stock.symbol)}:NSE`;

  return {
    ...stock,
    chg,
    chgPct,
    rsNifty: dynamicRsNifty,
    distToBreakoutPct,
    vwapDiffPct,
    bullishEmaStack,
    bearishEmaStack,
    emaAlignment,
    breakoutSignal,
    overallSignal,
    isEligible,
    invalidation: effectiveStop,
    setupDir: isEligible ? (isLong ? 'LONG' : 'SHORT') : 'WATCH',
    entryLow,
    entryHigh,
    target1,
    target2,
    tradingViewUrl,
    googleFinanceUrl
  };
}

function enrichIndex(idx) {
  const chg = idx.ltp - idx.prevClose;
  const chgPct = idx.prevClose > 0 ? (chg / idx.prevClose) * 100 : 0;
  const isVix = idx.symbol === 'INDIAVIX';

  if (isVix) {
    const elevated = idx.ltp >= 17.5;
    return {
      ...idx,
      chg,
      chgPct,
      setupBias: elevated ? 'HIGH VOLATILITY CAUTION' : 'LOW-VOL TRENDING REGIME',
      entryZone: '14.50 – 16.50 Low-Vol Regime Band',
      stopLoss: 'Alert if Spike > 17.50',
      target1: '14.50 (Lower Volatility Floor)',
      target2: '13.80 (Compression Zone)',
      rrRatio: 'Risk Gauge'
    };
  }

  const bullish = idx.ltp >= idx.vwap && chgPct >= -0.25;
  const step = Math.max(idx.ltp * 0.006, 25);
  const entryLow = Number((idx.vwap || idx.ltp * 0.996).toFixed(0));
  const entryHigh = Number((idx.ltp * 0.999).toFixed(0));
  const stopLossVal = bullish
    ? Number((Math.min(idx.support, idx.ltp - step * 1.1)).toFixed(0))
    : Number((Math.max(idx.resistance, idx.ltp + step * 1.1)).toFixed(0));
  const t1Val = bullish
    ? Number((Math.max(idx.resistance, idx.ltp + step * 1.8)).toFixed(0))
    : Number((Math.min(idx.support, idx.ltp - step * 1.8)).toFixed(0));
  const t2Val = bullish
    ? Number((t1Val + step * 1.4).toFixed(0))
    : Number((t1Val - step * 1.4).toFixed(0));

  return {
    ...idx,
    chg,
    chgPct,
    setupBias: bullish
      ? chgPct >= 0.8
        ? 'HIGH-CONVICTION LONG MOMENTUM'
        : 'BUY ON DIPS ABOVE VWAP'
      : 'DEFENSIVE / RANGE-BOUND',
    entryZone: `${formatINR(entryLow, 0)} – ${formatINR(entryHigh, 0)} (VWAP Confluence)`,
    stopLoss: `${formatINR(stopLossVal, 0)} (${bullish ? 'Below Put Wall / Support' : 'Above Call Wall'})`,
    target1: `${formatINR(t1Val, 0)} (${bullish ? 'Immediate Call Wall' : 'Put Support'})`,
    target2: `${formatINR(t2Val, 0)} (Measured Extension)`,
    rrRatio: bullish ? '1 : 2.2' : '1 : 1.8'
  };
}

function formatINR(num, decimals = 2) {
  return Number(num || 0).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function formatVol(vol) {
  if (!vol) return '—';
  if (vol >= 10000000) return `${(vol / 10000000).toFixed(2)} Cr`;
  if (vol >= 100000) return `${(vol / 100000).toFixed(2)} L`;
  return Number(vol).toLocaleString('en-IN');
}

// ============================================================================
// 3. MAIN DASHBOARD APPLICATION
// ============================================================================

export default function App() {
  // Active Page: 'fno' | 'n500' | 'sectors' | 'indices'
  const [activePage, setActivePage] = useState('fno');

  // Dynamic IST Clock State (updates every second so date/session status is always current)
  const [marketClock, setMarketClock] = useState(() => getIstMarketClock());

  // Auto-refresh & Live GitHub Sync State (fetches latest market_data.json directly from GitHub)
  const [isAutoPoll, setIsAutoPoll] = useState(true);
  const [pollIntervalSec, setPollIntervalSec] = useState(60);
  const [dataSourceMode, setDataSourceMode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SOURCE_MODE) || 'github_file';
    } catch {
      return 'github_file';
    }
  });
  const [githubFileUrl, setGithubFileUrl] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.GITHUB_URL) || DEFAULT_GITHUB_DATA_URL;
    } catch {
      return DEFAULT_GITHUB_DATA_URL;
    }
  });
  const [githubDataMeta, setGithubDataMeta] = useState(null);
  const [googleSheetCsvUrl, setGoogleSheetCsvUrl] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SHEET_URL) || '';
    } catch {
      return '';
    }
  });
  const [uploadedCsvQuotes, setUploadedCsvQuotes] = useState({});
  const [uploadedCsvMeta, setUploadedCsvMeta] = useState(null);
  const [uploadedImages, setUploadedImages] = useState([]);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [pollCount, setPollCount] = useState(0);
  const [feedStatus, setFeedStatus] = useState({
    state: 'syncing',
    label: 'Fetching latest NSE data from GitHub...',
    lastSync: new Date()
  });

  // Modals & Drawers
  const [showDataModal, setShowDataModal] = useState(false);
  const [showIpadModal, setShowIpadModal] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);

  // Market State (hydrates from v4 GitHub-synced snapshot while immediately pulling fresh GitHub JSON)
  const [indices, setIndices] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SNAPSHOT) || 'null');
      if (saved?.fromGitHub && Array.isArray(saved.indices) && saved.indices.length > 0) {
        return saved.indices;
      }
    } catch {
      // Ignore storage read error
    }
    return INITIAL_INDICES;
  });

  const [universeStocks, setUniverseStocks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SNAPSHOT) || 'null');
      if (saved?.fromGitHub && Array.isArray(saved.stocks) && saved.stocks.length > 0) {
        return saved.stocks;
      }
    } catch {
      // Ignore storage read error
    }
    return INITIAL_UNIVERSE;
  });

  const [flashMap, setFlashMap] = useState({});

  // Persist user settings & latest synced GitHub market snapshot in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SHEET_URL, googleSheetCsvUrl);
      localStorage.setItem(STORAGE_KEYS.SOURCE_MODE, dataSourceMode);
      localStorage.setItem(STORAGE_KEYS.GITHUB_URL, githubFileUrl);
    } catch {
      // Ignore storage write error
    }
  }, [googleSheetCsvUrl, dataSourceMode, githubFileUrl]);

  useEffect(() => {
    if (!githubDataMeta) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.SNAPSHOT,
        JSON.stringify({
          fromGitHub: true,
          updatedAt: new Date().toISOString(),
          meta: githubDataMeta,
          indices,
          stocks: universeStocks
        })
      );
    } catch {
      // Ignore storage quota error
    }
  }, [indices, universeStocks, githubDataMeta]);

  // Keep current IST date & market status ticking live
  useEffect(() => {
    const clockTimer = setInterval(() => {
      setMarketClock(getIstMarketClock());
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  // Screener Filters & Multi-Column Sorting Controls
  const [selectedSector, setSelectedSector] = useState('All Sectors');
  const [quickFilter, setQuickFilter] = useState('ALL');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [under2000Only, setUnder2000Only] = useState(false);
  const [relaxedMode, setRelaxedMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('momentumScore');
  const [sortDir, setSortDir] = useState('desc');
  const [sectorSortBy, setSectorSortBy] = useState('avgChgPct');
  const [sectorSortDir, setSectorSortDir] = useState('desc');
  const [indexSortBy, setIndexSortBy] = useState('convictionRank');
  const [indexSortDir, setIndexSortDir] = useState('asc');

  const applyMarketQuotes = useCallback((quoteMap, sourceState, sourceLabel) => {
    const newFlash = {};
    setUniverseStocks((prev) => {
      const existingSymbols = new Set(prev.map((s) => s.symbol));
      const updated = prev.map((s) => {
        const cleanKey = s.symbol.replace('&', '');
        const q = quoteMap[s.symbol] || quoteMap[cleanKey] || quoteMap[`${s.symbol}.NS`];
        if (!q || !q.ltp || isNaN(q.ltp)) return s;

        const nextLtp = Number(q.ltp.toFixed(2));
        if (nextLtp > s.ltp) newFlash[s.symbol] = 'up';
        else if (nextLtp < s.ltp) newFlash[s.symbol] = 'down';

        const nextPrevClose =
          q.prevClose && !isNaN(q.prevClose) ? Number(q.prevClose.toFixed(2)) : s.prevClose;
        const nextVol = q.volume && q.volume > 0 ? q.volume : s.volume;
        const nextAvgVol =
          q.avgVolume && q.avgVolume > 0 ? q.avgVolume : s.avgVolume || Math.round(nextVol / (s.rvol || 1.4));
        const nextRvol =
          q.rvol && q.rvol > 0
            ? Number(q.rvol.toFixed(2))
            : nextAvgVol > 0 && nextVol > 0
            ? Number(Math.max(0.4, Math.min(6.0, nextVol / nextAvgVol)).toFixed(2))
            : s.rvol;

        const nextHigh = q.dayHigh && q.dayHigh > 0 ? Math.max(q.dayHigh, nextLtp) : Math.max(s.dayHigh || nextLtp, nextLtp);
        const nextLow = q.dayLow && q.dayLow > 0 ? Math.min(q.dayLow, nextLtp) : Math.min(s.dayLow || nextLtp, nextLtp);
        const typicalVwap = Number(((nextHigh + nextLow + nextLtp) / 3).toFixed(2));
        const nextVwap = typicalVwap > 0 ? typicalVwap : s.vwap;

        const priceMovePct = nextPrevClose > 0 ? ((nextLtp - nextPrevClose) / nextPrevClose) * 100 : 0;
        const nextRsi =
          q.rsi && q.rsi > 0
            ? Number(q.rsi.toFixed(1))
            : Number(Math.min(88, Math.max(18, 52 + priceMovePct * 2.8)).toFixed(1));

        const nextMacd =
          nextLtp >= nextVwap && priceMovePct >= 0
            ? 'Bullish Cross'
            : nextLtp < nextVwap && priceMovePct < 0
            ? 'Bearish Cross'
            : s.macd;

        const nextSupertrend =
          nextLtp > (q.ema21 || s.ema21) ? 'Bullish' : nextLtp < (q.ema21 || s.ema21) ? 'Bearish' : 'Neutral';

        const nextScore = Math.round(
          Math.min(99, Math.max(35, 55 + Math.abs(priceMovePct) * 5.2 + (nextRvol - 1) * 12))
        );

        return {
          ...s,
          ltp: nextLtp,
          prevClose: nextPrevClose,
          dayHigh: nextHigh,
          dayLow: nextLow,
          volume: nextVol,
          avgVolume: nextAvgVol,
          rvol: nextRvol,
          vwap: nextVwap,
          rsi: nextRsi,
          macd: nextMacd,
          supertrend: nextSupertrend,
          momentumScore: nextScore,
          volExpansionPct: Math.round((nextRvol - 1) * 100),
          trendGrade: nextScore >= 88 ? 'A+' : nextScore >= 78 ? 'A' : nextScore >= 65 ? 'B' : 'C',
          ema9: q.ema9 && q.ema9 > 0 ? Number(q.ema9.toFixed(2)) : Number((s.ema9 * 0.7 + nextLtp * 0.3).toFixed(2)),
          ema21: q.ema21 && q.ema21 > 0 ? Number(q.ema21.toFixed(2)) : Number((s.ema21 * 0.85 + nextLtp * 0.15).toFixed(2)),
          ema36: q.ema36 && q.ema36 > 0 ? Number(q.ema36.toFixed(2)) : s.ema36,
          atrPct: q.atrPct && q.atrPct > 0 ? Number(q.atrPct.toFixed(2)) : s.atrPct,
          oiChgPct:
            q.oiChgPct !== undefined && !isNaN(q.oiChgPct)
              ? Number(q.oiChgPct.toFixed(1))
              : s.oiChgPct,
          pcr:
            q.pcr !== undefined && !isNaN(q.pcr) && q.pcr > 0
              ? Number(q.pcr.toFixed(2))
              : s.pcr
        };
      });

      // Also insert any brand-new NSE symbols from an uploaded Google Sheet CSV
      const newRows = [];
      Object.entries(quoteMap).forEach(([sym, q]) => {
        if (
          existingSymbols.has(sym) ||
          sym.startsWith('^') ||
          sym.includes('NIFTY') ||
          sym === 'SENSEX' ||
          sym === 'INDIAVIX' ||
          sym.endsWith('.NS') ||
          !q ||
          !q.ltp ||
          isNaN(q.ltp)
        ) {
          return;
        }
        const ltp = Number(q.ltp.toFixed(2));
        const prevClose = q.prevClose && !isNaN(q.prevClose) ? Number(q.prevClose.toFixed(2)) : ltp;
        const isBull = ltp >= prevClose;
        newRows.push({
          symbol: sym,
          name: `${sym} (Live Sheet)`,
          sector: 'Financials / NBFC',
          universe: ['FNO', 'N500'],
          capTier: 'Mid',
          lotSize: 500,
          fnoBan: false,
          deliveryPct: 55.0,
          atrPct: q.atrPct || 2.3,
          ltp,
          prevClose,
          dayHigh: q.dayHigh || ltp,
          dayLow: q.dayLow || prevClose,
          volume: q.volume || 2400000,
          avgVolume: q.avgVolume || 1600000,
          rvol: q.rvol || 1.55,
          liquidityScore: 91,
          oiChgPct: q.oiChgPct ?? 6.5,
          pcr: q.pcr || (isBull ? 1.16 : 0.78),
          oiBuildup: isBull ? 'Long Buildup' : 'Short Buildup',
          adx: 29.0,
          supertrend: isBull ? 'Bullish' : 'Bearish',
          resistance: Number((ltp * 1.012).toFixed(2)),
          support: Number((ltp * 0.988).toFixed(2)),
          vwap: Number(((ltp + prevClose) / 2).toFixed(2)),
          ema9: q.ema9 || Number((ltp * 0.996).toFixed(2)),
          ema21: q.ema21 || Number((ltp * 0.99).toFixed(2)),
          ema36: Number((ltp * 0.982).toFixed(2)),
          rsi: q.rsi || (isBull ? 61.5 : 41.5),
          macd: isBull ? 'Bullish Cross' : 'Bearish Cross',
          rsNifty: isBull ? 1.38 : 0.76,
          rsSector: 1.24,
          momentumScore: isBull ? 85 : 76,
          volExpansionPct: 55,
          trendGrade: 'A',
          invalidation: Number((ltp * (isBull ? 0.985 : 1.015)).toFixed(2)),
          falseBreakoutFlags: []
        });
      });

      return [...newRows, ...updated];
    });

    setIndices((prev) =>
      prev.map((idx) => {
        const q = quoteMap[idx.symbol] || quoteMap[idx.yfSymbol] || quoteMap[idx.gfSymbol];
        if (!q || !q.ltp || isNaN(q.ltp)) return idx;
        const nextLtp = Number(q.ltp.toFixed(2));
        const nextPrev =
          q.prevClose && !isNaN(q.prevClose) ? Number(q.prevClose.toFixed(2)) : idx.prevClose;
        const nextHigh = q.dayHigh && q.dayHigh > 0 ? q.dayHigh : Math.max(idx.high, nextLtp);
        const nextLow = q.dayLow && q.dayLow > 0 ? q.dayLow : Math.min(idx.low, nextLtp);
        const nextVol = q.volume && q.volume > 0 ? q.volume : idx.volume;
        const nextRvol =
          idx.avgVolume > 0 && nextVol > 0
            ? Number(Math.max(0.5, Math.min(4.5, nextVol / idx.avgVolume)).toFixed(2))
            : idx.rvol;
        const pctMove = nextPrev > 0 ? ((nextLtp - nextPrev) / nextPrev) * 100 : 0;
        return {
          ...idx,
          ltp: nextLtp,
          prevClose: nextPrev,
          high: nextHigh,
          low: nextLow,
          volume: nextVol,
          rvol: nextRvol,
          vwap: Number(((nextHigh + nextLow + nextLtp) / 3).toFixed(2)),
          rsi: Number(Math.min(85, Math.max(20, 54 + pctMove * 4.2)).toFixed(1))
        };
      })
    );

    setFlashMap(newFlash);
    setPollCount((c) => c + 1);
    setFeedStatus({ state: sourceState, label: sourceLabel, lastSync: new Date() });
    setTimeout(() => setFlashMap({}), 750);
  }, []);

  const fetchGitHubMarketFile = useCallback(async () => {
    const primaryUrl = normalizeGitHubFileUrl(githubFileUrl);
    const candidates = Array.from(
      new Set([primaryUrl, GITHUB_PAGES_DATA_URL, './market_data.json'].filter(Boolean))
    );

    for (const baseUrl of candidates) {
      try {
        const url = appendCacheBuster(baseUrl);
        const resp = await fetchWithTimeout(url, 12000);
        if (!resp.ok) continue;
        const payload = await resp.json();
        const transformed = transformGitHubMarketData(payload);
        if (transformed && transformed.stocks.length > 0) {
          return { transformed, sourceUrl: baseUrl };
        }
      } catch {
        // Try next GitHub mirror
      }
    }
    return null;
  }, [githubFileUrl]);

  const syncAllLiveData = useCallback(async () => {
    setFeedStatus((prev) => ({
      ...prev,
      state: 'syncing',
      label: 'Syncing latest NSE data from GitHub...'
    }));

    if (Object.keys(uploadedCsvQuotes).length > 0 && dataSourceMode === 'uploaded_csv') {
      applyMarketQuotes(
        uploadedCsvQuotes,
        'live_google',
        `Google Sheet CSV (${Object.keys(uploadedCsvQuotes).length} symbols)`
      );
      return;
    }

    try {
      // 1. Primary Source: User's GitHub Live JSON File (arvinarora-ops/nse-alphadesk/market_data.json)
      if (dataSourceMode === 'github_file' || dataSourceMode === 'auto') {
        const ghResult = await fetchGitHubMarketFile();
        if (ghResult) {
          const { transformed, sourceUrl } = ghResult;
          const newFlash = {};

          setUniverseStocks((prev) => {
            const prevPriceMap = {};
            prev.forEach((p) => {
              prevPriceMap[p.symbol] = p.ltp;
            });
            transformed.stocks.forEach((st) => {
              const oldLtp = prevPriceMap[st.symbol];
              if (oldLtp !== undefined && st.ltp > oldLtp) newFlash[st.symbol] = 'up';
              else if (oldLtp !== undefined && st.ltp < oldLtp) newFlash[st.symbol] = 'down';
            });
            return transformed.stocks;
          });

          setIndices(transformed.indices);
          const metaInfo = {
            fetchedAt: transformed.meta?.fetchedAt || 'Latest',
            lastTradingDate: transformed.meta?.lastTradingDate || '',
            stockCount: transformed.stocks.length,
            source: transformed.meta?.source || 'GitHub market_data.json',
            sourceUrl
          };
          setGithubDataMeta(metaInfo);
          setFlashMap(newFlash);
          setPollCount((c) => c + 1);
          setFeedStatus({
            state: 'live_github',
            label: `GitHub Live JSON (${transformed.stocks.length} stocks • Data: ${metaInfo.fetchedAt})`,
            lastSync: new Date()
          });
          setTimeout(() => setFlashMap({}), 750);

          // Re-apply any uploaded CSV quote overrides on top of fresh GitHub data
          if (Object.keys(uploadedCsvQuotes).length > 0) {
            applyMarketQuotes(
              uploadedCsvQuotes,
              'live_github',
              `GitHub Live JSON + CSV Override (${transformed.stocks.length} stocks)`
            );
          }
          return;
        }
      }

      // 2. Optional Secondary Source: Google Sheets =GOOGLEFINANCE() Published CSV Feed
      if ((dataSourceMode === 'google_csv' || dataSourceMode === 'auto') && googleSheetCsvUrl.trim()) {
        const normalizedUrl = normalizeGoogleSheetUrl(googleSheetCsvUrl);
        const candidates = [
          normalizedUrl,
          `https://corsproxy.io/?${encodeURIComponent(normalizedUrl)}`,
          `https://api.allorigins.win/raw?url=${encodeURIComponent(normalizedUrl)}`
        ];
        for (const targetUrl of candidates) {
          try {
            const resp = await fetchWithTimeout(targetUrl, 6000);
            if (resp.ok) {
              const text = await resp.text();
              const parsed = parseFlexibleCsvToQuotes(text);
              const merged = { ...uploadedCsvQuotes, ...parsed };
              if (Object.keys(merged).length > 0) {
                applyMarketQuotes(
                  merged,
                  'live_google',
                  `Google Sheets GOOGLEFINANCE CSV (${Object.keys(merged).length} tickers)`
                );
                return;
              }
            }
          } catch {
            // Try next proxy candidate
          }
        }
      }
    } catch {
      // Fallback cleanly to persisted localStorage snapshot
    }

    if (Object.keys(uploadedCsvQuotes).length > 0) {
      applyMarketQuotes(
        uploadedCsvQuotes,
        'live_google',
        `Loaded Google Sheet CSV (${Object.keys(uploadedCsvQuotes).length} symbols)`
      );
      return;
    }

    setPollCount((c) => c + 1);
    setFeedStatus({
      state: 'local_snapshot',
      label: 'Offline / Cached Snapshot (Click Force Sync Now to retry GitHub)',
      lastSync: new Date()
    });
  }, [dataSourceMode, googleSheetCsvUrl, uploadedCsvQuotes, applyMarketQuotes, fetchGitHubMarketFile]);

  // Live Symbol Lookup: checks latest GitHub market_data.json first, then Yahoo v8 candle fallback
  const handleLiveWebLookup = useCallback(
    async (rawSymbol) => {
      const cleanSym = (rawSymbol || '')
        .trim()
        .toUpperCase()
        .replace(/^NSE:/, '')
        .replace(/\.NS$/, '');
      if (!cleanSym) return null;

      // 1. Check fresh GitHub market_data.json first
      const ghResult = await fetchGitHubMarketFile();
      if (ghResult) {
        const found = ghResult.transformed.stocks.find((st) => st.symbol === cleanSym);
        if (found) {
          setUniverseStocks(ghResult.transformed.stocks);
          setIndices(ghResult.transformed.indices);
          setFeedStatus({
            state: 'live_github',
            label: `GitHub Live JSON: ${cleanSym} ₹${found.ltp} (RSI ${found.rsi}, RVOL ${found.rvol}x)`,
            lastSync: new Date()
          });
          return { symbol: cleanSym, ltp: found.ltp, prevClose: found.prevClose, volume: found.volume };
        }
      }

      // 2. Fallback to Yahoo v8 chart for symbols outside NSE 200
      const chartUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        `${cleanSym}.NS`
      )}?range=1mo&interval=1d`;
      const proxies = [
        `https://corsproxy.io/?${encodeURIComponent(chartUrl)}`,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(chartUrl)}`,
        `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(chartUrl)}`
      ];

      for (const proxyUrl of proxies) {
        try {
          const res = await fetchWithTimeout(proxyUrl, 6000);
          if (res.ok) {
            const data = await res.json();
            const result = data?.chart?.result?.[0];
            const meta = result?.meta;
            const quoteSeries = result?.indicators?.quote?.[0] || {};
            const rawCloses = (quoteSeries.close || []).filter((v) => typeof v === 'number' && !isNaN(v));
            const rawHighs = (quoteSeries.high || []).filter((v) => typeof v === 'number' && !isNaN(v));
            const rawLows = (quoteSeries.low || []).filter((v) => typeof v === 'number' && !isNaN(v));
            const rawVols = (quoteSeries.volume || []).filter((v) => typeof v === 'number' && v > 0);

            const liveLtp = Number((meta?.regularMarketPrice || rawCloses[rawCloses.length - 1] || 0).toFixed(2));
            if (liveLtp > 0) {
              const livePrev = Number(
                (
                  meta?.regularMarketPreviousClose ||
                  meta?.chartPreviousClose ||
                  (rawCloses.length > 1 ? rawCloses[rawCloses.length - 2] : liveLtp)
                ).toFixed(2)
              );
              const liveVol = Number(meta?.regularMarketVolume || rawVols[rawVols.length - 1] || 2100000);
              const avgVol20 =
                rawVols.length > 1
                  ? rawVols.slice(0, -1).reduce((a, b) => a + b, 0) / (rawVols.length - 1)
                  : liveVol;
              const computedRvol = avgVol20 > 0 ? Number(Math.max(0.4, Math.min(6, liveVol / avgVol20)).toFixed(2)) : 1.45;
              const computedEma9 = Number((computeEmaSeries(rawCloses, 9) || liveLtp * 0.996).toFixed(2));
              const computedEma21 = Number((computeEmaSeries(rawCloses, 21) || liveLtp * 0.99).toFixed(2));
              const computedEma36 = Number((computeEmaSeries(rawCloses, 36) || liveLtp * 0.982).toFixed(2));
              const computedRsi = Number(computeRsi14(rawCloses).toFixed(1));
              const computedAtrPct = Number(computeAtrPct14(rawHighs, rawLows, rawCloses).toFixed(2));
              const recentHigh = rawHighs.length ? Math.max(...rawHighs.slice(-10)) : liveLtp * 1.015;
              const recentLow = rawLows.length ? Math.min(...rawLows.slice(-10)) : liveLtp * 0.985;

              setUniverseStocks((prev) => {
                const exists = prev.some((item) => item.symbol === cleanSym);
                const isBull = liveLtp >= livePrev;
                if (exists) {
                  return prev.map((item) =>
                    item.symbol === cleanSym
                      ? {
                          ...item,
                          ltp: liveLtp,
                          prevClose: livePrev,
                          volume: liveVol,
                          avgVolume: Math.round(avgVol20),
                          rvol: computedRvol,
                          ema9: computedEma9,
                          ema21: computedEma21,
                          ema36: computedEma36,
                          rsi: computedRsi,
                          atrPct: computedAtrPct,
                          resistance: Number(recentHigh.toFixed(2)),
                          support: Number(recentLow.toFixed(2))
                        }
                      : item
                  );
                }
                const newStock = {
                  symbol: cleanSym,
                  name: meta?.longName || meta?.shortName || `${cleanSym} Ltd`,
                  sector: 'Capital Goods / Defence',
                  universe: ['FNO', 'N500'],
                  capTier: 'Large',
                  lotSize: 500,
                  fnoBan: false,
                  deliveryPct: 56.0,
                  atrPct: computedAtrPct,
                  ltp: liveLtp,
                  prevClose: livePrev,
                  dayHigh: Number((meta?.regularMarketDayHigh || liveLtp).toFixed(2)),
                  dayLow: Number((meta?.regularMarketDayLow || livePrev).toFixed(2)),
                  volume: liveVol,
                  avgVolume: Math.round(avgVol20),
                  rvol: computedRvol,
                  liquidityScore: 94,
                  oiChgPct: 7.4,
                  pcr: isBull ? 1.18 : 0.76,
                  oiBuildup: isBull ? 'Long Buildup' : 'Short Buildup',
                  adx: 29.4,
                  supertrend: liveLtp >= computedEma21 ? 'Bullish' : 'Bearish',
                  resistance: Number(recentHigh.toFixed(2)),
                  support: Number(recentLow.toFixed(2)),
                  vwap: Number(((liveLtp + livePrev) / 2).toFixed(2)),
                  ema9: computedEma9,
                  ema21: computedEma21,
                  ema36: computedEma36,
                  rsi: computedRsi,
                  macd: liveLtp >= computedEma9 ? 'Bullish Cross' : 'Bearish Cross',
                  rsNifty: isBull ? 1.42 : 0.74,
                  rsSector: 1.25,
                  momentumScore: isBull ? 86 : 75,
                  volExpansionPct: Math.round((computedRvol - 1) * 100),
                  trendGrade: 'A',
                  invalidation: Number((liveLtp * (isBull ? 0.984 : 1.016)).toFixed(2)),
                  falseBreakoutFlags: []
                };
                return [newStock, ...prev];
              });

              setFeedStatus({
                state: 'live_yahoo',
                label: `Yahoo Finance 1M Candles: ${cleanSym} ₹${liveLtp} (RSI ${computedRsi}, RVOL ${computedRvol}x)`,
                lastSync: new Date()
              });
              return { symbol: cleanSym, ltp: liveLtp, prevClose: livePrev, volume: liveVol };
            }
          }
        } catch {
          // Try next proxy
        }
      }
      return null;
    },
    [fetchGitHubMarketFile]
  );

  // Sync immediately on mount
  useEffect(() => {
    syncAllLiveData();
  }, [syncAllLiveData]);

  // Periodic auto-sync timer
  useEffect(() => {
    if (!isAutoPoll) return;
    const id = setInterval(syncAllLiveData, pollIntervalSec * 1000);
    return () => clearInterval(id);
  }, [isAutoPoll, pollIntervalSec, syncAllLiveData]);

  // Automatically re-sync from GitHub whenever user returns to this browser tab / iPad window
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncAllLiveData();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [syncAllLiveData]);

  const enrichedIndices = useMemo(() => {
    const base = indices.map(enrichIndex);
    const rankedNonVix = base
      .filter((i) => i.symbol !== 'INDIAVIX')
      .toSorted((a, b) => {
        const scoreA = a.chgPct * 12 + (a.rsi - 50) * 1.4 + (a.rvol - 1) * 8;
        const scoreB = b.chgPct * 12 + (b.rsi - 50) * 1.4 + (b.rvol - 1) * 8;
        return scoreB - scoreA;
      });
    const rankMap = {};
    rankedNonVix.forEach((item, idx) => {
      rankMap[item.symbol] = idx + 1;
    });
    return base.map((item) => ({
      ...item,
      convictionRank: item.symbol === 'INDIAVIX' ? base.length : rankMap[item.symbol] || base.length
    }));
  }, [indices]);

  const niftyLiveChgPct = useMemo(() => {
    const nifty = enrichedIndices.find((i) => i.symbol === 'NIFTY_50');
    return nifty ? nifty.chgPct : 0;
  }, [enrichedIndices]);

  const enrichedUniverse = useMemo(
    () => universeStocks.map((s) => enrichStock(s, relaxedMode, niftyLiveChgPct)),
    [universeStocks, relaxedMode, niftyLiveChgPct]
  );

  const pageUniverse = useMemo(() => {
    if (activePage === 'n500') {
      return enrichedUniverse.filter((s) => s.universe.includes('N500'));
    }
    return enrichedUniverse.filter((s) => s.universe.includes('FNO'));
  }, [enrichedUniverse, activePage]);

  const filteredAndSortedStocks = useMemo(() => {
    return pageUniverse
      .filter((s) => {
        if (eligibleOnly && !s.isEligible) return false;
        if (under2000Only && s.ltp > 2000) return false;
        if (selectedSector !== 'All Sectors' && s.sector !== selectedSector) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (
            !s.symbol.toLowerCase().includes(q) &&
            !s.name.toLowerCase().includes(q) &&
            !s.sector.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (quickFilter === 'GAINERS') return s.chgPct > 0;
        if (quickFilter === 'LOSERS') return s.chgPct < 0;
        if (quickFilter === 'HIGH_VOL') return s.volume >= 10000000;
        if (quickFilter === 'HIGH_RVOL') return s.rvol >= 1.5;
        if (quickFilter === 'HIGH_PCR') return s.pcr >= 1.1;
        if (quickFilter === 'BREAKOUT') {
          return s.breakoutSignal === 'CONFIRMED BREAKOUT' || s.breakoutSignal === 'APPROACHING RESISTANCE';
        }
        if (quickFilter === 'OI_SURGE') return s.oiChgPct >= 9.0;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'symbol') {
          return sortDir === 'desc'
            ? b.symbol.localeCompare(a.symbol)
            : a.symbol.localeCompare(b.symbol);
        }
        const valA = a[sortBy] ?? 0;
        const valB = b[sortBy] ?? 0;
        return sortDir === 'desc' ? valB - valA : valA - valB;
      });
  }, [
    pageUniverse,
    eligibleOnly,
    under2000Only,
    selectedSector,
    searchQuery,
    quickFilter,
    sortBy,
    sortDir
  ]);

  const sectoralSummary = useMemo(() => {
    const rows = SECTORS.filter((s) => s !== 'All Sectors').map((sector) => {
      const items = enrichedUniverse.filter((st) => st.sector === sector);
      const advances = items.filter((st) => st.chgPct >= 0).length;
      const avgChgPct = items.length ? items.reduce((acc, i) => acc + i.chgPct, 0) / items.length : 0;
      const totalVolume = items.reduce((acc, i) => acc + (i.volume || 0), 0);
      const avgRvol = items.length ? items.reduce((acc, i) => acc + i.rvol, 0) / items.length : 0;
      const avgPcr = items.length ? items.reduce((acc, i) => acc + i.pcr, 0) / items.length : 1;
      const avgOiChg = items.length ? items.reduce((acc, i) => acc + i.oiChgPct, 0) / items.length : 0;
      const avgRs = items.length ? items.reduce((acc, i) => acc + i.rsNifty, 0) / items.length : 1;
      const rrgQuadrant =
        avgRs >= 1.25 && avgChgPct >= 1.0
          ? 'LEADING'
          : avgRs >= 1.0 && avgChgPct >= 0
          ? 'IMPROVING'
          : avgRs >= 0.85 && avgChgPct < 0
          ? 'WEAKENING'
          : 'LAGGARD';
      return {
        sector,
        items,
        advances,
        total: items.length,
        avgChgPct,
        totalVolume,
        avgRvol,
        avgPcr,
        avgOiChg,
        avgRs,
        rrgQuadrant
      };
    });

    return rows.sort((a, b) => {
      const valA = a[sectorSortBy] ?? 0;
      const valB = b[sectorSortBy] ?? 0;
      return sectorSortDir === 'desc' ? valB - valA : valA - valB;
    });
  }, [enrichedUniverse, sectorSortBy, sectorSortDir]);

  const sortedIndices = useMemo(() => {
    return [...enrichedIndices].sort((a, b) => {
      const valA = a[indexSortBy] ?? 0;
      const valB = b[indexSortBy] ?? 0;
      return indexSortDir === 'desc' ? valB - valA : valA - valB;
    });
  }, [enrichedIndices, indexSortBy, indexSortDir]);

  const activeDrawerStock = useMemo(() => {
    if (!selectedStock) return null;
    return enrichedUniverse.find((s) => s.symbol === selectedStock.symbol) || selectedStock;
  }, [selectedStock, enrichedUniverse]);

  const handleStockSort = (field) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'symbol' ? 'asc' : 'desc');
    }
  };

  const handleDownloadIpadSnapshot = () => {
    const rowsHtml = filteredAndSortedStocks
      .map(
        (s) => `
      <tr>
        <td><strong>${s.symbol}</strong><br><small style="color:#94a3b8">${s.sector} • Lot ${s.lotSize}</small></td>
        <td style="text-align:right;font-family:monospace"><strong>₹${formatINR(s.ltp)}</strong><br><span style="color:${
          s.chgPct >= 0 ? '#34d399' : '#fb7185'
        }">${s.chgPct >= 0 ? '+' : ''}${s.chgPct.toFixed(2)}%</span></td>
        <td style="text-align:right;font-family:monospace">Vol ${formatVol(s.volume)} • RVOL ${s.rvol.toFixed(
          2
        )}x<br><small style="color:#38bdf8">OI +${s.oiChgPct}% • PCR ${s.pcr}</small></td>
        <td style="font-family:monospace;font-size:12px">${
          s.isEligible
            ? `<strong style="color:${s.setupDir === 'LONG' ? '#34d399' : '#fb7185'}">${
                s.setupDir
              }</strong> Entry: ₹${formatINR(s.entryLow, 1)}–${formatINR(
                s.entryHigh,
                1
              )}<br><span style="color:#fb7185">SL: ₹${formatINR(
                s.invalidation,
                1
              )}</span> | <span style="color:#6ee7b7">T1: ₹${formatINR(s.target1, 1)} • T2: ₹${formatINR(
                s.target2,
                1
              )}</span>`
            : '<span style="color:#94a3b8">Watchlist</span>'
        }</td>
        <td style="text-align:center"><a href="${
          s.tradingViewUrl
        }" target="_blank" rel="noopener" style="display:inline-block;padding:6px 10px;background:#0284c7;color:#fff;text-decoration:none;border-radius:8px;font-weight:700;font-size:12px">TV Chart ↗</a></td>
      </tr>`
      )
      .join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="NSE Screener" />
<title>NSE F&O & Nifty 500 Screener — ${marketClock.dateBadge}</title>
<style>
  body { background:#020617; color:#f1f5f9; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; margin:0; padding:16px; }
  .wrap { overflow-x:auto; margin-top:14px; border:1px solid #1e293b; border-radius:14px; background:#0f172a; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th { background:#020617; color:#94a3b8; font-size:11px; text-transform:uppercase; padding:10px 12px; border-bottom:1px solid #1e293b; text-align:left; }
  td { padding:10px 12px; border-bottom:1px solid #1e293b; white-space:nowrap; }
</style>
</head>
<body>
  <h1 style="margin:0;font-size:19px">NSE ${activePage === 'n500' ? 'Nifty 500' : 'F&O'} Screener Snapshot (${marketClock.dateBadge})</h1>
  <p style="margin:4px 0 0;font-size:12px;color:#94a3b8">Synced ${marketClock.dateBadge} ${marketClock.timeBadge} IST • Source: ${feedStatus.label}</p>
  <div class="wrap"><table><thead><tr><th>Stock</th><th style="text-align:right">LTP & %Chg</th><th style="text-align:right">Vol / RVOL / OI / PCR</th><th>Entry / SL / Targets</th><th style="text-align:center">Chart</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NSE-${activePage.toUpperCase()}-Screener-iPad.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const istTimeString = feedStatus.lastSync.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-200 pb-12">
      {/* ================================================================== */}
      {/* TOP HEADER BAR & LIVE INDICES TICKER STRIP                        */}
      {/* ================================================================== */}
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-[1680px] mx-auto px-3 sm:px-6 py-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand & Live Auto-Sync Badge */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 via-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <Activity className="w-5 h-5 text-slate-950 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                    NSE F&amp;O &amp; NIFTY 500 <span className="text-cyan-400">RESEARCH TERMINAL</span>
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      marketClock.isLiveHours
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                    }`}
                  >
                    <Clock className="w-2.5 h-2.5" />
                    {marketClock.statusLabel} • {marketClock.dateBadge} {marketClock.timeBadge} IST
                  </span>
                  <button
                    onClick={() => setShowDataModal(true)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                      feedStatus.state === 'syncing'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                        : feedStatus.state.startsWith('live')
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                    }`}
                  >
                    {isAutoPoll ? (
                      <Wifi className="w-3 h-3 text-emerald-400 animate-pulse" />
                    ) : (
                      <WifiOff className="w-3 h-3 text-amber-400" />
                    )}
                    <span>
                      {feedStatus.label} • Last Sync {istTimeString} IST (#{pollCount})
                    </span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Live GitHub Auto-Sync (<span className="font-mono text-cyan-300/90">arvinarora-ops/nse-alphadesk/market_data.json</span>)
                  {githubDataMeta?.lastTradingDate ? ` • Session ${githubDataMeta.lastTradingDate}` : ''} • Optional Google Sheets CSV &amp; Image Upload
                </p>
              </div>
            </div>

            {/* Navigation Tabs + Auto Refresh + CSV/Image Upload + Save to iPad */}
            <div className="flex flex-wrap items-center gap-2">
              <nav className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5 overflow-x-auto">
                {[
                  { id: 'fno', label: 'NSE F&O', icon: BarChart3 },
                  { id: 'n500', label: 'Nifty 500', icon: Layers },
                  { id: 'sectors', label: 'Sectors & RRG', icon: Compass },
                  { id: 'indices', label: 'Indices (H7)', icon: FileText }
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActivePage(tab.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        activePage === tab.id
                          ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5 gap-0.5">
                <button
                  onClick={() => setIsAutoPoll(!isAutoPoll)}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold ${
                    isAutoPoll ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}
                  title="Toggle Auto-Sync"
                >
                  {isAutoPoll ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isAutoPoll ? (pollIntervalSec >= 60 ? `${pollIntervalSec / 60}m` : `${pollIntervalSec}s`) : 'Off'}</span>
                </button>
                {[
                  { sec: 30, label: '30s' },
                  { sec: 60, label: '1m' },
                  { sec: 300, label: '5m' }
                ].map((opt) => (
                  <button
                    key={opt.sec}
                    onClick={() => {
                      setPollIntervalSec(opt.sec);
                      setIsAutoPoll(true);
                    }}
                    className={`hidden sm:inline-block px-2 py-1 rounded-lg text-[11px] font-mono ${
                      isAutoPoll && pollIntervalSec === opt.sec
                        ? 'bg-slate-800 text-cyan-300 font-bold'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <button
                  onClick={syncAllLiveData}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25 border border-cyan-500/30"
                  title="Force Sync Latest NSE Market Data from GitHub Now"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${feedStatus.state === 'syncing' ? 'animate-spin text-emerald-400' : ''}`}
                  />
                  <span>Force Sync Now</span>
                </button>
              </div>

              <button
                onClick={() => setShowDataModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-xs font-semibold text-cyan-300"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>GitHub Feed / CSV</span>
                {uploadedImages.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-violet-500/30 text-violet-200 text-[10px] font-mono">
                    {uploadedImages.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setShowIpadModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-xs shadow-md shadow-cyan-900/30"
              >
                <Tablet className="w-3.5 h-3.5" />
                <span>Save on iPad</span>
              </button>
            </div>
          </div>

          {/* Live Index Ticker Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {enrichedIndices.map((idx) => {
              const isVix = idx.symbol === 'INDIAVIX';
              const isGood = isVix ? idx.chgPct <= 0 : idx.chgPct >= 0;
              return (
                <button
                  key={idx.symbol}
                  onClick={() => setActivePage('indices')}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800/90 text-xs font-mono whitespace-nowrap transition-colors"
                >
                  <span className="font-sans font-semibold text-slate-300">{idx.name}</span>
                  <span className="font-bold text-white">{formatINR(idx.ltp)}</span>
                  <span className={`font-semibold ${isGood ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {idx.chgPct >= 0 ? '+' : ''}
                    {idx.chgPct.toFixed(2)}%
                  </span>
                  {!isVix && (
                    <span className="text-[10px] text-cyan-300/90 hidden xl:inline">
                      OI {idx.oiChgPct >= 0 ? '+' : ''}
                      {idx.oiChgPct}% • PCR {idx.pcr}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ================================================================== */}
      {/* ACTIVE VIEW: 'fno' | 'n500' | 'sectors' | 'indices'                */}
      {/* ================================================================== */}
      <main className="max-w-[1680px] mx-auto px-3 sm:px-6 py-5 space-y-5">
        {(activePage === 'fno' || activePage === 'n500') && (
          <StockScreenerView
            pageMode={activePage}
            stocks={filteredAndSortedStocks}
            totalInUniverse={pageUniverse.length}
            eligibleInUniverse={pageUniverse.filter((s) => s.isEligible).length}
            selectedSector={selectedSector}
            setSelectedSector={setSelectedSector}
            quickFilter={quickFilter}
            setQuickFilter={setQuickFilter}
            eligibleOnly={eligibleOnly}
            setEligibleOnly={setEligibleOnly}
            under2000Only={under2000Only}
            setUnder2000Only={setUnder2000Only}
            relaxedMode={relaxedMode}
            setRelaxedMode={setRelaxedMode}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            sortBy={sortBy}
            setSortBy={setSortBy}
            sortDir={sortDir}
            setSortDir={setSortDir}
            onSortColumn={handleStockSort}
            onLiveWebLookup={handleLiveWebLookup}
            uploadedImages={uploadedImages}
            onOpenLightbox={setLightboxImage}
            onOpenImportModal={() => setShowDataModal(true)}
            flashMap={flashMap}
            onSelectStock={setSelectedStock}
          />
        )}

        {activePage === 'sectors' && (
          <SectoralListingView
            sectoralSummary={sectoralSummary}
            sectorSortBy={sectorSortBy}
            setSectorSortBy={setSectorSortBy}
            sectorSortDir={sectorSortDir}
            setSectorSortDir={setSectorSortDir}
            onSelectStock={setSelectedStock}
            onJumpToScreener={(sectorName, targetPage = 'fno') => {
              setSelectedSector(sectorName);
              setActivePage(targetPage);
            }}
          />
        )}

        {activePage === 'indices' && (
          <IndicesResearchView
            indices={sortedIndices}
            marketClock={marketClock}
            feedLabel={feedStatus.label}
            indexSortBy={indexSortBy}
            setIndexSortBy={setIndexSortBy}
            indexSortDir={indexSortDir}
            setIndexSortDir={setIndexSortDir}
            topSetups={enrichedUniverse
              .filter((s) => s.isEligible)
              .toSorted((a, b) => b.momentumScore - a.momentumScore)}
            onSelectStock={setSelectedStock}
          />
        )}
      </main>

      {/* ================================================================== */}
      {/* SLIDE-OVER DRAWER: F&O LOT & POSITION RISK CALCULATOR              */}
      {/* ================================================================== */}
      {activeDrawerStock && (
        <PositionRiskDrawer stock={activeDrawerStock} onClose={() => setSelectedStock(null)} />
      )}

      {/* ================================================================== */}
      {/* MODAL: SAVE / BOOKMARK / EXPORT FOR IPAD                            */}
      {/* ================================================================== */}
      {showIpadModal && (
        <SaveToIpadModal
          onDownloadSnapshot={handleDownloadIpadSnapshot}
          onClose={() => setShowIpadModal(false)}
        />
      )}

      {/* ================================================================== */}
      {/* MODAL: IMAGE LIGHTBOX PREVIEW                                      */}
      {/* ================================================================== */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-white">{lightboxImage.name}</span>
              <button
                onClick={() => setLightboxImage(null)}
                className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-slate-950 flex justify-center">
              <img
                src={lightboxImage.dataUrl}
                alt={lightboxImage.name}
                className="max-h-[78vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: GITHUB LIVE DATA FILE / CSV UPLOAD / IMAGE UPLOAD           */}
      {/* ================================================================== */}
      {showDataModal && (
        <FeedConnectorModal
          dataSourceMode={dataSourceMode}
          setDataSourceMode={setDataSourceMode}
          githubFileUrl={githubFileUrl}
          setGithubFileUrl={setGithubFileUrl}
          githubDataMeta={githubDataMeta}
          googleSheetCsvUrl={googleSheetCsvUrl}
          setGoogleSheetCsvUrl={setGoogleSheetCsvUrl}
          uploadedCsvMeta={uploadedCsvMeta}
          onCsvLoaded={(parsedQuotes, metaInfo) => {
            setUploadedCsvQuotes(parsedQuotes);
            setUploadedCsvMeta(metaInfo);
            setDataSourceMode('uploaded_csv');
            applyMarketQuotes(
              parsedQuotes,
              'live_google',
              `Google Sheet CSV (${Object.keys(parsedQuotes).length} symbols)`
            );
          }}
          uploadedImages={uploadedImages}
          setUploadedImages={setUploadedImages}
          feedStatus={feedStatus}
          onSyncAndClose={() => {
            syncAllLiveData();
            setShowDataModal(false);
          }}
          onClose={() => setShowDataModal(false)}
        />
      )}
    </div>
  );
}

// ============================================================================
// 4. SCREENER VIEW (SHARED FOR NSE F&O & NIFTY 500 WITH INDIVIDUAL SORTERS)
// ============================================================================

function StockScreenerView({
  pageMode,
  stocks,
  totalInUniverse,
  eligibleInUniverse,
  selectedSector,
  setSelectedSector,
  quickFilter,
  setQuickFilter,
  eligibleOnly,
  setEligibleOnly,
  under2000Only,
  setUnder2000Only,
  relaxedMode,
  setRelaxedMode,
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  sortDir,
  setSortDir,
  onSortColumn,
  onLiveWebLookup,
  uploadedImages,
  onOpenLightbox,
  onOpenImportModal,
  flashMap,
  onSelectStock
}) {
  const [liveLookupLoading, setLiveLookupLoading] = useState(false);
  const [liveLookupMsg, setLiveLookupMsg] = useState('');

  const isFnO = pageMode === 'fno';
  const breakoutsCount = stocks.filter(
    (s) => s.breakoutSignal === 'CONFIRMED BREAKOUT' || s.breakoutSignal === 'APPROACHING RESISTANCE'
  ).length;
  const highRvolCount = stocks.filter((s) => s.rvol >= 1.5).length;

  const triggerLiveSearch = async () => {
    if (!searchQuery.trim() || !onLiveWebLookup) return;
    setLiveLookupLoading(true);
    setLiveLookupMsg('');
    const res = await onLiveWebLookup(searchQuery);
    setLiveLookupLoading(false);
    if (res) {
      setLiveLookupMsg(`Synced ${res.symbol} live @ ₹${formatINR(res.ltp)}`);
    } else {
      setLiveLookupMsg('Filtered local NSE universe (external proxy offline)');
    }
    setTimeout(() => setLiveLookupMsg(''), 3500);
  };

  const SortTh = ({ label, field, align = 'right', borderRight = false }) => {
    const active = sortBy === field;
    return (
      <th
        onClick={() => onSortColumn(field)}
        className={`px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider cursor-pointer hover:text-white select-none whitespace-nowrap transition-colors ${
          active ? 'text-cyan-300 bg-cyan-950/25' : 'text-slate-400'
        } ${align === 'left' ? 'text-left' : align === 'center' ? 'text-center' : 'text-right'} ${
          borderRight ? 'border-r border-slate-800/80' : ''
        }`}
      >
        <span className="inline-flex items-center gap-1">
          {label}
          {active ? (
            sortDir === 'desc' ? (
              <ArrowDown className="w-3 h-3 text-cyan-400" />
            ) : (
              <ArrowUp className="w-3 h-3 text-cyan-400" />
            )
          ) : (
            <ArrowUpDown className="w-3 h-3 text-slate-600" />
          )}
        </span>
      </th>
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          onClick={() => {
            setEligibleOnly(false);
            setQuickFilter('ALL');
            setSelectedSector('All Sectors');
          }}
          className="text-left p-3.5 rounded-2xl border border-slate-800 bg-slate-900/75 hover:border-slate-700"
        >
          <div className="text-[11px] font-semibold text-slate-400">
            {isFnO ? 'NSE F&O Universe' : 'Nifty 500 Universe'}
          </div>
          <div className="text-xl font-bold text-white mt-0.5">{totalInUniverse} Stocks</div>
          <div className="text-[11px] text-cyan-400 mt-0.5">{eligibleInUniverse} Eligible with Trade Levels</div>
        </button>

        <button
          onClick={() => setQuickFilter(quickFilter === 'BREAKOUT' ? 'ALL' : 'BREAKOUT')}
          className={`text-left p-3.5 rounded-2xl border transition-all ${
            quickFilter === 'BREAKOUT'
              ? 'border-emerald-500/50 bg-emerald-950/25'
              : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-400">Head 2 • Breakouts &amp; Near Res</div>
          <div className="text-xl font-bold text-white mt-0.5">{breakoutsCount} Setups</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Confirmed + Within 1.8% of Resistance</div>
        </button>

        <button
          onClick={() => setQuickFilter(quickFilter === 'HIGH_RVOL' ? 'ALL' : 'HIGH_RVOL')}
          className={`text-left p-3.5 rounded-2xl border transition-all ${
            quickFilter === 'HIGH_RVOL'
              ? 'border-cyan-500/50 bg-cyan-950/25'
              : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-400">Head 1 • High Relative Volume</div>
          <div className="text-xl font-bold text-white mt-0.5">{highRvolCount} Stocks</div>
          <div className="text-[11px] text-emerald-400 mt-0.5">RVOL ≥ 1.50x Participation</div>
        </button>

        <button
          onClick={() => setEligibleOnly(!eligibleOnly)}
          className={`text-left p-3.5 rounded-2xl border transition-all ${
            eligibleOnly
              ? 'border-emerald-500/50 bg-emerald-950/25'
              : 'bg-slate-900/75 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-400">Eligible Setups Filter</div>
          <div className="text-xl font-bold text-white mt-0.5">
            {eligibleOnly ? 'Eligible Only' : `Showing ${stocks.length}`}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Click to toggle Entry, SL &amp; T1/T2 view</div>
        </button>
      </div>

      {/* Multi-Parameter Arrangement & Zero-Setup Live Search Bar */}
      <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Live Web Search Bar */}
          <div className="flex items-center gap-1.5 flex-1 min-w-[260px] max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') triggerLiveSearch();
                }}
                placeholder="Live Web Search NSE symbol (e.g. TATAMOTORS, HAL)..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-8 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              onClick={triggerLiveSearch}
              disabled={liveLookupLoading || !searchQuery.trim()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 text-cyan-300 border border-cyan-500/40 text-xs font-semibold whitespace-nowrap"
              title="Fetch live NSE price via zero-setup web search"
            >
              <Sparkles className={`w-3.5 h-3.5 ${liveLookupLoading ? 'animate-spin' : ''}`} />
              <span>{liveLookupLoading ? 'Fetching...' : 'Live Search'}</span>
            </button>
          </div>

          {liveLookupMsg && (
            <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
              {liveLookupMsg}
            </span>
          )}

          {/* Sector Dropdown */}
          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {SECTORS.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          {/* Arrange By Parameter Selector + Asc/Desc Direction */}
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-[11px] text-slate-400 font-semibold whitespace-nowrap">Arrange By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              {SORT_FIELDS.map((f) => (
                <option key={f.id} value={f.id} className="bg-slate-900 text-white">
                  {f.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-mono font-bold text-cyan-300"
              title="Toggle Ascending / Descending Order"
            >
              {sortDir === 'desc' ? (
                <>
                  <ArrowDown className="w-3 h-3" />
                  <span>High → Low</span>
                </>
              ) : (
                <>
                  <ArrowUp className="w-3 h-3" />
                  <span>Low → High</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            { id: 'ALL', label: 'All Stocks' },
            { id: 'GAINERS', label: 'Bullish Gainers (>0%)' },
            { id: 'LOSERS', label: 'Bearish / Short Buildup (<0%)' },
            { id: 'HIGH_VOL', label: 'High Volume (≥1.0 Cr)' },
            { id: 'HIGH_RVOL', label: 'High RVOL (≥1.5x)' },
            { id: 'HIGH_PCR', label: 'High PCR (≥1.10)' },
            { id: 'OI_SURGE', label: 'OI Surge (≥+9%)' },
            { id: 'BREAKOUT', label: 'Breakout Confirmed' }
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => setQuickFilter(chip.id)}
              className={`px-2.5 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors ${
                quickFilter === chip.id
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
          <button
            onClick={() => setUnder2000Only(!under2000Only)}
            className={`px-2.5 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors ${
              under2000Only
                ? 'bg-violet-500/20 text-violet-300 border-violet-500/50'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            LTP ≤ ₹2,000
          </button>
          {!isFnO && (
            <button
              onClick={() => setRelaxedMode(!relaxedMode)}
              className={`px-2.5 py-1 rounded-xl text-xs font-semibold border whitespace-nowrap transition-colors ${
                relaxedMode
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {relaxedMode ? 'Inclusive Mode (RVOL ≥ 1.05x)' : 'Standard Thresholds'}
            </button>
          )}
        </div>
      </div>

      {/* Uploaded Chart / Option Chain Screenshot Gallery Bar */}
      {uploadedImages && uploadedImages.length > 0 && (
        <div className="bg-slate-900/80 border border-violet-500/30 rounded-2xl p-3 flex items-center justify-between gap-3 overflow-x-auto">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-violet-300 whitespace-nowrap flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4" />
              Uploaded Reference Charts ({uploadedImages.length}):
            </span>
            {uploadedImages.map((img, i) => (
              <div
                key={i}
                onClick={() => onOpenLightbox(img)}
                className="flex items-center gap-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl p-1.5 pr-3 shrink-0 cursor-pointer"
              >
                <img src={img.dataUrl} alt={img.name} className="w-10 h-10 object-cover rounded-lg" />
                <div>
                  <div className="text-[11px] font-semibold text-white max-w-[140px] truncate flex items-center gap-1">
                    <span>{img.name}</span>
                    <Maximize2 className="w-3 h-3 text-cyan-400 shrink-0" />
                  </div>
                  <div className="text-[10px] text-slate-400">{img.uploadedAt}</div>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={onOpenImportModal}
            className="px-3 py-1.5 rounded-xl bg-violet-500/20 text-violet-300 border border-violet-500/40 text-xs font-semibold whitespace-nowrap"
          >
            Manage Uploads
          </button>
        </div>
      )}

      {/* Main Screener Table with Individual Clickable Column Sorters */}
      {stocks.length === 0 ? (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-300">No stocks match the selected filter combination.</p>
          <button
            onClick={() => {
              setSelectedSector('All Sectors');
              setQuickFilter('ALL');
              setEligibleOnly(false);
              setUnder2000Only(false);
              setSearchQuery('');
            }}
            className="px-4 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bg-slate-900/85 border border-slate-800/90 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/90 text-[10px] font-bold uppercase tracking-widest">
                  <th colSpan={3} className="px-3 py-1.5 text-slate-300 border-r border-slate-800/80">
                    {isFnO ? 'NSE F&O Contract (Click Headers to Sort)' : 'Nifty 500 Stock (Click Headers to Sort)'}
                  </th>
                  <th colSpan={5} className="px-3 py-1.5 text-cyan-400 border-r border-slate-800/80 bg-cyan-950/10">
                    Head 1 • Volume, RVOL, OI Chg %, PCR &amp; Volatility
                  </th>
                  <th colSpan={2} className="px-3 py-1.5 text-emerald-400 border-r border-slate-800/80 bg-emerald-950/10">
                    Head 2 • Breakout Level, Dist %, Signal &amp; Risk Flag
                  </th>
                  <th colSpan={2} className="px-3 py-1.5 text-violet-400 border-r border-slate-800/80 bg-violet-950/10">
                    Head 3 • RS vs Nifty/Sector, Score &amp; Grade
                  </th>
                  <th colSpan={3} className="px-3 py-1.5 text-amber-400 border-r border-slate-800/80 bg-amber-950/10">
                    Head 4 • RSI, MACD, VWAP %, 9/21/36 EMA &amp; Invalidation
                  </th>
                  <th colSpan={2} className="px-3 py-1.5 text-emerald-300 bg-emerald-950/20">
                    Eligible Levels &amp; Chart Links
                  </th>
                </tr>

                <tr className="border-b border-slate-800 bg-slate-900/95">
                  <SortTh label="Symbol" field="symbol" align="left" />
                  <SortTh label="Price (LTP)" field="ltp" />
                  <SortTh label="Change %" field="chgPct" borderRight />
                  <SortTh label="Volume" field="volume" />
                  <SortTh label="RVOL" field="rvol" />
                  <SortTh label="OI Chg %" field="oiChgPct" />
                  <SortTh label="PCR" field="pcr" />
                  <SortTh label="ATR %" field="atrPct" borderRight />
                  <SortTh label="Res / Dist%" field="distToBreakoutPct" />
                  <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-r border-slate-800/80">
                    Signal &amp; Risk Flag
                  </th>
                  <SortTh label="RS Nifty" field="rsNifty" />
                  <SortTh label="Score / Grade" field="momentumScore" borderRight />
                  <SortTh label="RSI / MACD" field="rsi" />
                  <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                    VWAP% &amp; EMA Stack
                  </th>
                  <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 text-right whitespace-nowrap border-r border-slate-800/80">
                    S/R &amp; Invalid
                  </th>
                  <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300 whitespace-nowrap min-w-[225px]">
                    Entry / SL / T1-T2
                  </th>
                  <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300 text-center whitespace-nowrap">
                    TV / GF Links
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/70 text-xs">
                {stocks.map((s) => {
                  const isPos = s.chgPct >= 0;
                  const flash = flashMap[s.symbol];
                  return (
                    <tr
                      key={s.symbol}
                      onClick={() => onSelectStock(s)}
                      className={`cursor-pointer transition-colors hover:bg-slate-800/60 ${
                        flash === 'up' ? 'bg-emerald-500/10' : flash === 'down' ? 'bg-rose-500/10' : ''
                      }`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white text-sm">{s.symbol}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300">
                            {isFnO ? `Lot ${s.lotSize}` : `${s.capTier} • Del ${s.deliveryPct}%`}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">{s.sector}</div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                        <div className="font-bold text-slate-100">₹{formatINR(s.ltp)}</div>
                        <div className="text-[10px] text-slate-500">Prev ₹{formatINR(s.prevClose, 1)}</div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap border-r border-slate-800/80">
                        <div
                          className={`inline-flex items-center gap-0.5 text-xs font-bold px-1.5 py-0.5 rounded ${
                            isPos ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {isPos ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                          {isPos ? '+' : ''}
                          {s.chgPct.toFixed(2)}%
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                        <div className="text-slate-200 font-semibold">{formatVol(s.volume)}</div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                        <div className={`text-xs font-bold ${s.rvol >= 1.5 ? 'text-emerald-400' : 'text-cyan-300'}`}>
                          {s.rvol.toFixed(2)}x
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                        <div className={`font-semibold ${s.oiChgPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {s.oiChgPct >= 0 ? '+' : ''}
                          {s.oiChgPct.toFixed(1)}%
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                        <div className={`font-semibold ${s.pcr >= 1.0 ? 'text-cyan-300' : 'text-amber-300'}`}>
                          {s.pcr.toFixed(2)}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap border-r border-slate-800/80">
                        <div className="text-amber-300">{s.atrPct.toFixed(1)}%</div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                        <div className="text-slate-200 font-semibold">₹{formatINR(s.resistance, 1)}</div>
                        <div
                          className={`text-[11px] ${
                            s.distToBreakoutPct <= 0 ? 'text-emerald-400 font-bold' : 'text-slate-400'
                          }`}
                        >
                          {s.distToBreakoutPct <= 0
                            ? `+${Math.abs(s.distToBreakoutPct).toFixed(2)}% Breakout`
                            : `${s.distToBreakoutPct.toFixed(2)}% to Res`}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 border-r border-slate-800/80 min-w-[175px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            s.breakoutSignal === 'CONFIRMED BREAKOUT'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : s.breakoutSignal === 'APPROACHING RESISTANCE'
                              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                              : s.breakoutSignal === 'FALSE BREAKOUT RISK'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {s.breakoutSignal === 'CONFIRMED BREAKOUT' && <CheckCircle2 className="w-3 h-3" />}
                          {s.breakoutSignal === 'APPROACHING RESISTANCE' && <TrendingUp className="w-3 h-3" />}
                          {s.breakoutSignal === 'FALSE BREAKOUT RISK' && <ShieldAlert className="w-3 h-3" />}
                          {s.breakoutSignal}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {s.falseBreakoutFlags?.length ? s.falseBreakoutFlags[0] : `${s.oiBuildup} • ADX ${s.adx}`}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                        <div className={`font-bold ${s.rsNifty >= 1.2 ? 'text-emerald-400' : 'text-slate-200'}`}>
                          {s.rsNifty.toFixed(2)}
                        </div>
                        <div className="text-[10px] text-slate-400">Sec {s.rsSector.toFixed(2)}</div>
                      </td>

                      <td className="px-3 py-2.5 text-right whitespace-nowrap border-r border-slate-800/80">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono font-bold text-white">{s.momentumScore}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              s.trendGrade === 'A+'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : s.trendGrade === 'A'
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {s.trendGrade}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">VolExp +{s.volExpansionPct}%</div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                        <div className={`font-bold ${s.rsi > 75 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          RSI {s.rsi.toFixed(1)}
                        </div>
                        <div className="text-[10px] font-sans font-semibold text-cyan-300">{s.macd}</div>
                      </td>

                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="text-[11px] font-mono">
                          <span className="text-slate-400">VWAP </span>
                          <span className={s.vwapDiffPct >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                            {s.vwapDiffPct >= 0 ? '+' : ''}
                            {s.vwapDiffPct.toFixed(2)}%
                          </span>
                        </div>
                        <div className={`text-[10px] mt-0.5 ${s.bullishEmaStack ? 'text-cyan-300 font-medium' : 'text-slate-400'}`}>
                          {s.emaAlignment}
                        </div>
                      </td>

                      <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap border-r border-slate-800/80">
                        <div className="text-[11px] text-slate-300">
                          S: ₹{formatINR(s.support, 0)} / R: ₹{formatINR(s.resistance, 0)}
                        </div>
                        <div className="text-[10px] text-rose-400">Inv: ₹{formatINR(s.invalidation, 1)}</div>
                      </td>

                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {s.isEligible ? (
                          <div className="space-y-0.5 font-mono text-[11px]">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.2 rounded text-[9px] font-sans font-bold border ${
                                  s.setupDir === 'LONG'
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                }`}
                              >
                                {s.setupDir}
                              </span>
                              <span className="text-cyan-300 font-semibold">
                                ₹{formatINR(s.entryLow, 1)}–{formatINR(s.entryHigh, 1)}
                              </span>
                            </div>
                            <div className="text-[10px]">
                              <span className="text-rose-400">SL ₹{formatINR(s.invalidation, 1)}</span>
                              <span className="text-slate-600"> • </span>
                              <span className="text-emerald-400">
                                T1 ₹{formatINR(s.target1, 1)} / T2 ₹{formatINR(s.target2, 1)}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500">Monitor / No Setup</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={s.tradingViewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 transition-colors"
                          >
                            <span>TV Chart</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <a
                            href={s.googleFinanceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center px-2 py-1.5 rounded-lg text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                          >
                            GF
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. SECTORAL LISTING & INTERACTIVE RRG QUADRANT VIEW
// ============================================================================

function SectoralListingView({
  sectoralSummary,
  sectorSortBy,
  setSectorSortBy,
  sectorSortDir,
  setSectorSortDir,
  onSelectStock,
  onJumpToScreener
}) {
  const quadrantColors = {
    LEADING: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    IMPROVING: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    WEAKENING: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    LAGGARD: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
  };

  return (
    <div className="space-y-5">
      {/* Header & Sector Sort Controls */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">NSE Sectoral Listing &amp; Relative Rotation Graph (RRG)</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Live sector momentum, advance/decline breadth, RVOL, OI buildup &amp; constituent trade levels.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[11px] text-slate-400 font-semibold">Arrange Sectors By:</span>
          <select
            value={sectorSortBy}
            onChange={(e) => setSectorSortBy(e.target.value)}
            className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
          >
            <option value="avgChgPct" className="bg-slate-900">Avg % Change</option>
            <option value="avgRs" className="bg-slate-900">RS vs Nifty 50</option>
            <option value="avgRvol" className="bg-slate-900">Avg RVOL</option>
            <option value="totalVolume" className="bg-slate-900">Total Volume</option>
            <option value="avgOiChg" className="bg-slate-900">Avg OI Chg %</option>
            <option value="avgPcr" className="bg-slate-900">Avg PCR</option>
          </select>
          <button
            onClick={() => setSectorSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-mono font-bold text-cyan-300"
          >
            {sectorSortDir === 'desc' ? '↓' : '↑'}
          </button>
        </div>
      </div>

      {/* RRG Interactive Scatter Plot + 4-Quadrant Summary Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Interactive SVG RRG Scatter Plot */}
        <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Live Sectoral RRG Map (RS vs Nifty 50)
            </span>
            <span className="text-[10px] font-mono text-slate-400">Center: RS 1.00 / 0.0%</span>
          </div>
          <svg viewBox="0 0 320 240" className="w-full h-56 rounded-xl bg-slate-950 border border-slate-800/90">
            {/* Quadrant Tints */}
            <rect x="160" y="0" width="160" height="120" fill="rgba(16,185,129,0.08)" />
            <rect x="0" y="0" width="160" height="120" fill="rgba(6,182,212,0.07)" />
            <rect x="160" y="120" width="160" height="120" fill="rgba(245,158,11,0.07)" />
            <rect x="0" y="120" width="160" height="120" fill="rgba(244,63,94,0.07)" />
            {/* Crosshairs */}
            <line x1="160" y1="0" x2="160" y2="240" stroke="#334155" strokeDasharray="3 3" />
            <line x1="0" y1="120" x2="320" y2="120" stroke="#334155" strokeDasharray="3 3" />
            {/* Quadrant Labels */}
            <text x="245" y="16" fill="#34d399" fontSize="9" fontWeight="bold">LEADING</text>
            <text x="10" y="16" fill="#22d3ee" fontSize="9" fontWeight="bold">IMPROVING</text>
            <text x="235" y="232" fill="#fbbf24" fontSize="9" fontWeight="bold">WEAKENING</text>
            <text x="10" y="232" fill="#fb7185" fontSize="9" fontWeight="bold">LAGGING</text>

            {sectoralSummary.map((sec) => {
              const cx = Math.max(22, Math.min(298, 160 + (sec.avgRs - 1.0) * 110));
              const cy = Math.max(22, Math.min(218, 120 - sec.avgChgPct * 24));
              const dotColor =
                sec.rrgQuadrant === 'LEADING'
                  ? '#34d399'
                  : sec.rrgQuadrant === 'IMPROVING'
                  ? '#22d3ee'
                  : sec.rrgQuadrant === 'WEAKENING'
                  ? '#fbbf24'
                  : '#fb7185';
              return (
                <g
                  key={sec.sector}
                  onClick={() => onJumpToScreener(sec.sector, 'fno')}
                  className="cursor-pointer"
                >
                  <circle cx={cx} cy={cy} r="6" fill={dotColor} fillOpacity="0.85" />
                  <text x={cx + 8} y={cy + 3} fill="#e2e8f0" fontSize="8.5" fontWeight="600">
                    {sec.sector.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* RRG 4-Quadrant Summary Grid */}
        <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              quad: 'LEADING',
              title: 'LEADING QUADRANT (High RS & Positive Momentum)',
              desc: 'Strong institutional long buildup and relative outperformance vs Nifty 50.'
            },
            {
              quad: 'IMPROVING',
              title: 'IMPROVING QUADRANT (Recovering RS & Breadth)',
              desc: 'Rotating higher with constructive VWAP support and selective breakouts.'
            },
            {
              quad: 'WEAKENING',
              title: 'WEAKENING QUADRANT (Fading Momentum)',
              desc: 'Mixed breadth or profit-booking pullbacks; focus on stock-specific leaders.'
            },
            {
              quad: 'LAGGARD',
              title: 'LAGGARD QUADRANT (Low RS & Short Buildup)',
              desc: 'Facing supply pressure; suitable only for tactical short setups.'
            }
          ].map((qBox) => {
            const matching = sectoralSummary.filter((s) => s.rrgQuadrant === qBox.quad);
            return (
              <div
                key={qBox.quad}
                className="bg-slate-900/75 border border-slate-800 rounded-2xl p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${quadrantColors[qBox.quad]}`}>
                    {qBox.title}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">{matching.length} Sectors</span>
                </div>
                <p className="text-[11px] text-slate-400">{qBox.desc}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {matching.length === 0 ? (
                    <span className="text-[11px] text-slate-500">None currently in quadrant</span>
                  ) : (
                    matching.map((m) => (
                      <button
                        key={m.sector}
                        onClick={() => onJumpToScreener(m.sector, 'fno')}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                      >
                        <span>{m.sector}</span>
                        <span className={`font-mono text-[11px] ${m.avgChgPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {m.avgChgPct >= 0 ? '+' : ''}
                          {m.avgChgPct.toFixed(2)}%
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
        {sectoralSummary.map((sec) => {
          const isPos = sec.avgChgPct >= 0;
          return (
            <div
              key={sec.sector}
              className="bg-slate-900/85 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between space-y-2.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-white truncate">{sec.sector}</h3>
                  <span className={`font-mono text-xs font-bold ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isPos ? '+' : ''}
                    {sec.avgChgPct.toFixed(2)}%
                  </span>
                </div>
                <div className={`mt-1.5 inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${quadrantColors[sec.rrgQuadrant]}`}>
                  {sec.rrgQuadrant} • RS {sec.avgRs.toFixed(2)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono bg-slate-950/80 p-2 rounded-xl border border-slate-800/80">
                <div>
                  <span className="text-slate-500 block text-[9px] font-sans">Volume</span>
                  <span className="text-slate-200 font-semibold">{formatVol(sec.totalVolume)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px] font-sans">Avg RVOL</span>
                  <span className="text-emerald-400 font-semibold">{sec.avgRvol.toFixed(2)}x</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px] font-sans">Avg PCR</span>
                  <span className="text-cyan-300">{sec.avgPcr.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px] font-sans">Avg OI Chg</span>
                  <span className="text-emerald-300">+{sec.avgOiChg.toFixed(1)}%</span>
                </div>
              </div>

              <button
                onClick={() => onJumpToScreener(sec.sector, 'fno')}
                className="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300 transition-colors"
              >
                Open in Screener →
              </button>
            </div>
          );
        })}
      </div>

      {/* Detailed Sector Constituent Breakdown */}
      <div className="space-y-4">
        {sectoralSummary.map((sec) => (
          <div key={sec.sector} className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h3 className="text-sm font-bold text-white">{sec.sector}</h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-300">
                  {sec.items.length} Stocks • {sec.advances}/{sec.total} Adv
                </span>
              </div>
              <span className="text-xs font-mono text-cyan-300">
                Avg {sec.avgChgPct >= 0 ? '+' : ''}
                {sec.avgChgPct.toFixed(2)}% • RVOL {sec.avgRvol.toFixed(2)}x • PCR {sec.avgPcr.toFixed(2)} • OI +
                {sec.avgOiChg.toFixed(1)}%
              </span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {sec.items.map((st) => (
                <div
                  key={st.symbol}
                  onClick={() => onSelectStock(st)}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-800/50 cursor-pointer text-xs"
                >
                  <div className="min-w-[200px]">
                    <div className="font-bold text-white">
                      {st.symbol}{' '}
                      <span className="font-mono text-[11px] text-slate-400">₹{formatINR(st.ltp)}</span>{' '}
                      <span className={`font-mono text-[11px] ${st.chgPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        ({st.chgPct >= 0 ? '+' : ''}
                        {st.chgPct.toFixed(2)}%)
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      Vol {formatVol(st.volume)} • RVOL {st.rvol.toFixed(2)}x • OI +{st.oiChgPct}% • PCR {st.pcr}
                    </div>
                  </div>

                  <div className="font-mono text-[11px]">
                    {st.isEligible ? (
                      <>
                        <span className="text-cyan-300 font-semibold">
                          Entry ₹{formatINR(st.entryLow, 1)}–{formatINR(st.entryHigh, 1)}
                        </span>
                        <span className="text-slate-600"> | </span>
                        <span className="text-rose-400">SL ₹{formatINR(st.invalidation, 1)}</span>
                        <span className="text-slate-600"> | </span>
                        <span className="text-emerald-400">
                          T1 ₹{formatINR(st.target1, 1)} • T2 ₹{formatINR(st.target2, 1)}
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-500">Watchlist</span>
                    )}
                  </div>

                  <a
                    href={st.tradingViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 text-[11px] font-semibold"
                  >
                    <span>TV Chart</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 6. INDICES COMPLETE RESEARCH REPORT VIEW (HEAD 7 + SORTING + NO-TRADE)
// ============================================================================

function IndicesResearchView({
  indices,
  marketClock,
  feedLabel,
  indexSortBy,
  setIndexSortBy,
  indexSortDir,
  setIndexSortDir,
  topSetups,
  onSelectStock
}) {
  const [copiedReport, setCopiedReport] = useState(false);

  const reportText = useMemo(() => {
    const lines = [
      `NSE INDICES & F&O RESEARCH REPORT (HEAD 7 — ${marketClock.dateBadge} ${marketClock.timeBadge} IST)`,
      `Data Source: ${feedLabel}`,
      '------------------------------------------------------------',
      ...indices.map((idx) => {
        const pct = idx.chgPct.toFixed(2);
        return `${idx.convictionRank}. ${idx.name}: ${formatINR(idx.ltp)} (${Number(pct) >= 0 ? '+' : ''}${pct}%) | Vol ${formatVol(
          idx.volume
        )} | RVOL ${idx.rvol}x | OI +${idx.oiChgPct}% | PCR ${idx.pcr} | Max Pain ${idx.maxPain} | RSI ${idx.rsi} | Bias: ${
          idx.setupBias
        } | Entry: ${idx.entryZone} | SL: ${idx.stopLoss} | T1/T2: ${idx.target1} / ${idx.target2}`;
      }),
      '------------------------------------------------------------',
      'NO-TRADE & RISK GOVERNANCE RULES:',
      '- Avoid counter-trend longs in weak sectors trading below session VWAP & 21 EMA.',
      '- Stand aside from naked option selling if India VIX spikes above 17.50 or stock RSI exceeds 75 without pullback.',
      '- Cap single-trade risk at 0.5%–1.0% of capital and honor invalidation stops immediately.'
    ];
    return lines.join('\n');
  }, [indices, marketClock, feedLabel]);

  const handleCopyReport = () => {
    navigator.clipboard?.writeText(reportText);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2200);
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 mb-1.5">
            INSTRUCTION 7 • LIVE INDICES RESEARCH REPORT ({marketClock.dateBadge})
          </div>
          <h2 className="text-lg font-bold text-white">
            NSE Indices Technical, Volume, PCR, OI &amp; Ranked Trade Setup Analysis
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Covers Nifty 50, Nifty Bank, Nifty Fin Service, Nifty IT, Nifty PSU Bank, Midcap 100, Sensex &amp; India VIX.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={indexSortBy}
              onChange={(e) => setIndexSortBy(e.target.value)}
              className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              <option value="convictionRank" className="bg-slate-900">Conviction Rank</option>
              <option value="chgPct" className="bg-slate-900">% Change</option>
              <option value="volume" className="bg-slate-900">Volume</option>
              <option value="rvol" className="bg-slate-900">RVOL</option>
              <option value="pcr" className="bg-slate-900">PCR</option>
              <option value="oiChgPct" className="bg-slate-900">OI Change %</option>
            </select>
            <button
              onClick={() => setIndexSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-mono font-bold text-cyan-300"
            >
              {indexSortDir === 'desc' ? '↓' : '↑'}
            </button>
          </div>

          <button
            onClick={handleCopyReport}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{copiedReport ? 'Report Copied!' : 'Copy Full Report'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {indices.map((idx) => {
          const isVix = idx.symbol === 'INDIAVIX';
          const isPos = isVix ? idx.chgPct <= 0 : idx.chgPct >= 0;
          return (
            <div
              key={idx.symbol}
              className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[11px] font-bold text-cyan-300">
                      Rank #{idx.convictionRank}
                    </span>
                    <h3 className="text-base font-bold text-white">{idx.name}</h3>
                    <span
                      className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                        isPos ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {formatINR(idx.ltp)} ({idx.chgPct >= 0 ? '+' : ''}
                      {idx.chgPct.toFixed(2)}%)
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-emerald-300 mt-1">{idx.setupBias}</div>
                </div>

                <a
                  href={`https://in.tradingview.com/chart/?symbol=${encodeURIComponent(idx.tvSymbol)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 text-[11px] font-semibold whitespace-nowrap"
                >
                  <span>TV Chart</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs bg-slate-950/90 p-2.5 rounded-xl border border-slate-800/80">
                <div>
                  <span className="text-[10px] text-slate-500 font-sans block">Vol / RVOL</span>
                  <span className="text-white font-semibold">{formatVol(idx.volume)}</span>
                  <span className="text-[10px] text-cyan-300 block">RVOL {idx.rvol.toFixed(2)}x</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-sans block">OI Chg / PCR</span>
                  <span className="text-emerald-400 font-semibold">
                    {idx.oiChgPct >= 0 ? '+' : ''}
                    {idx.oiChgPct}%
                  </span>
                  <span className="text-[10px] text-slate-300 block">PCR {idx.pcr}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-sans block">Put / Call Wall</span>
                  <span className="text-emerald-300 text-[11px] block">{idx.putWall}</span>
                  <span className="text-rose-300 text-[11px] block">{idx.callWall}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-sans block">RSI / Max Pain</span>
                  <span className="text-cyan-300 text-[11px] block">RSI {idx.rsi}</span>
                  <span className="text-amber-300 text-[11px] block">MP {formatINR(idx.maxPain, 0)}</span>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-slate-100">Sector &amp; Volume Context:</strong> {idx.sectorTrend}
              </p>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 font-mono text-[11px] space-y-1">
                <div>
                  <span className="text-cyan-300 font-semibold">Entry Zone:</span> {idx.entryZone}
                </div>
                <div>
                  <span className="text-rose-400 font-semibold">Stop / Invalidation:</span> {idx.stopLoss}
                </div>
                <div>
                  <span className="text-emerald-400 font-semibold">Targets:</span> T1 {idx.target1} • T2 {idx.target2}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-900/85 border border-slate-800 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-white">Ranked Eligible Setups (By Momentum Score, RVOL &amp; Trend)</h3>
          <div className="divide-y divide-slate-800/80">
            {topSetups.slice(0, 6).map((st, i) => (
              <div
                key={st.symbol}
                onClick={() => onSelectStock(st)}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-slate-800/40 px-2 rounded-lg text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-cyan-500/15 text-cyan-300 font-mono font-bold flex items-center justify-center text-[11px]">
                    {i + 1}
                  </span>
                  <div>
                    <div className="font-bold text-white">
                      {st.symbol}{' '}
                      <span className="font-mono text-[11px] text-emerald-400">
                        (Score {st.momentumScore} • {st.chgPct >= 0 ? '+' : ''}
                        {st.chgPct.toFixed(2)}% • RVOL {st.rvol.toFixed(2)}x • PCR {st.pcr})
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-300">
                      Entry ₹{formatINR(st.entryLow, 1)}–{formatINR(st.entryHigh, 1)} • SL ₹{formatINR(st.invalidation, 1)} • T1 ₹
                      {formatINR(st.target1, 1)} • T2 ₹{formatINR(st.target2, 1)}
                    </div>
                  </div>
                </div>
                <a
                  href={st.tradingViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 text-[11px] font-semibold"
                >
                  <span>TV Chart</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-rose-950/15 border border-rose-500/30 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
            <Ban className="w-4 h-4" />
            <span>No-Trade Decision &amp; Risk Governance</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-2 list-disc list-inside leading-relaxed">
            <li>
              <strong className="text-white">No-Trade Weak-Breadth Longs:</strong> Avoid counter-trend longs in lagging sectors trading below session VWAP and 21 EMA.
            </li>
            <li>
              <strong className="text-white">No-Trade on Volatility Spikes:</strong> Stand aside from naked option selling if India VIX spikes above <span className="font-mono text-rose-300">17.50</span>.
            </li>
            <li>
              <strong className="text-white">No-Trade on Weak Participation:</strong> Skip breakout trades lacking <span className="font-mono text-cyan-300">RVOL ≥ 1.20x</span> or trading on the wrong side of session VWAP.
            </li>
            <li>
              <strong className="text-white">Hard Risk Cap:</strong> Cap per-trade risk at <span className="font-mono text-emerald-300">0.5%–1.0%</span> of capital and honor invalidation stops immediately.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. SLIDE-OVER DRAWER: HEAD 4 TECHNICALS + HEAD 6 F&O LOT/RISK CALCULATOR
// ============================================================================

function PositionRiskDrawer({ stock, onClose }) {
  const [capital, setCapital] = useState(500000);
  const [riskPct, setRiskPct] = useState(1.0);
  const [entryPrice, setEntryPrice] = useState(stock.ltp);
  const [stopLoss, setStopLoss] = useState(stock.invalidation);
  const [target1, setTarget1] = useState(stock.target1 || Number((stock.ltp * 1.03).toFixed(2)));
  const [target2, setTarget2] = useState(stock.target2 || Number((stock.ltp * 1.05).toFixed(2)));

  useEffect(() => {
    setEntryPrice(stock.ltp);
    setStopLoss(stock.invalidation);
    const pts = Math.abs(stock.ltp - stock.invalidation) || stock.ltp * 0.012;
    setTarget1(stock.target1 || Number((stock.ltp + pts * 2).toFixed(2)));
    setTarget2(stock.target2 || Number((stock.ltp + pts * 3).toFixed(2)));
  }, [stock]);

  const calc = useMemo(() => {
    const maxRiskRs = (capital * riskPct) / 100;
    const ptsRisk = Math.abs(entryPrice - stopLoss);
    const riskPerLot = ptsRisk * (stock.lotSize || 1);
    const lots = riskPerLot > 0 ? Math.floor(maxRiskRs / riskPerLot) : 0;
    const totalQty = lots * (stock.lotSize || 1);
    const actualRiskRs = totalQty * ptsRisk;
    const approxMargin = totalQty * entryPrice * 0.22;
    const rewardT1 = Math.abs(target1 - entryPrice);
    const rr = ptsRisk > 0 ? rewardT1 / ptsRisk : 0;
    return { maxRiskRs, ptsRisk, lots, totalQty, actualRiskRs, approxMargin, rr };
  }, [capital, riskPct, entryPrice, stopLoss, target1, stock.lotSize]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-slate-900 border-l border-slate-800 h-full overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white">{stock.symbol}</h2>
              <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-cyan-500/20 text-cyan-300">
                Lot {stock.lotSize}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {stock.name} • {stock.sector}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={stock.tradingViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 text-xs font-semibold"
            >
              <span>TV Chart</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button onClick={onClose} className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 font-mono text-xs">
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-sans block">LTP / %Chg</span>
            <span className="text-sm font-bold text-white">₹{formatINR(stock.ltp)}</span>
            <span className={`block text-[10px] ${stock.chgPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {stock.chgPct >= 0 ? '+' : ''}
              {stock.chgPct.toFixed(2)}%
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-sans block">OI Chg / PCR</span>
            <span className="text-sm font-bold text-emerald-400">
              +{stock.oiChgPct}% / {stock.pcr}
            </span>
            <span className="block text-[10px] text-cyan-300">RVOL {stock.rvol.toFixed(2)}x</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-sans block">VWAP / RSI</span>
            <span className="text-sm font-bold text-cyan-300">₹{formatINR(stock.vwap)}</span>
            <span className="block text-[10px] text-slate-300">RSI {stock.rsi}</span>
          </div>
        </div>

        <div className="bg-slate-950/90 border border-cyan-500/30 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <Calculator className="w-4 h-4" />
              Head 6 • F&amp;O Lot &amp; Risk Calculator
            </h3>
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300">
              R:R 1 : {calc.rr.toFixed(2)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Capital (₹)</label>
              <input
                type="number"
                step={50000}
                value={capital}
                onChange={(e) => setCapital(Math.max(10000, Number(e.target.value)))}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Max Risk: <span className="text-emerald-400 font-bold">{riskPct}%</span> (₹{formatINR(calc.maxRiskRs, 0)})
              </label>
              <input
                type="range"
                min="0.25"
                max="3.0"
                step="0.25"
                value={riskPct}
                onChange={(e) => setRiskPct(Number(e.target.value))}
                className="w-full accent-cyan-500 mt-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Entry (₹)</label>
              <input
                type="number"
                step="0.5"
                value={entryPrice}
                onChange={(e) => setEntryPrice(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono text-cyan-300"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Stop-Loss (₹)</label>
              <input
                type="number"
                step="0.5"
                value={stopLoss}
                onChange={(e) => setStopLoss(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono text-rose-400"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Target 1 (₹)</label>
              <input
                type="number"
                step="0.5"
                value={target1}
                onChange={(e) => setTarget1(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono text-emerald-400"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Target 2 (₹)</label>
              <input
                type="number"
                step="0.5"
                value={target2}
                onChange={(e) => setTarget2(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs font-mono text-emerald-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 font-mono">
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-sans block">Lots / Qty</span>
              <span className="text-sm font-bold text-white">
                {calc.lots} Lots ({calc.totalQty})
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-sans block">Actual Risk</span>
              <span className="text-sm font-bold text-rose-400">₹{formatINR(calc.actualRiskRs, 0)}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-sans block">Est. Margin</span>
              <span className="text-sm font-bold text-cyan-300">₹{formatINR(calc.approxMargin, 0)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. MODALS: SAVE ON IPAD + GOOGLE SHEETS CSV / IMAGE UPLOAD / WEB SYNC
// ============================================================================

function SaveToIpadModal({ onDownloadSnapshot, onClose }) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined' && window.location.href) {
      navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Tablet className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">Save Dashboard on iPad</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/30 space-y-2">
          <div className="text-xs font-bold text-cyan-300">1. Download HTML Snapshot to iPad Files</div>
          <p className="text-xs text-slate-300">
            Saves a standalone HTML file with your current sort order, eligible trade levels, and TradingView links directly to your iPad Files app.
          </p>
          <button
            onClick={onDownloadSnapshot}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
          >
            <Download className="w-4 h-4" />
            Download iPad Snapshot (.html)
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="text-xs font-bold text-emerald-300">2. Add to iPad Home Screen (Safari)</div>
          <p className="text-xs text-slate-300">
            Open in Safari on iPad, tap{' '}
            <strong className="text-white inline-flex items-center gap-1">
              <Share2 className="w-3 h-3 text-cyan-400" /> Share
            </strong>{' '}
            → <strong className="text-white">Add to Home Screen</strong>.
          </p>
          <button
            onClick={handleCopyLink}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs"
          >
            <Bookmark className="w-3.5 h-3.5 text-cyan-400" />
            {copied ? 'Dashboard Link Copied!' : 'Copy Dashboard Link'}
          </button>
        </div>
      </div>
    </div>
  );
}

function FeedConnectorModal({
  dataSourceMode,
  setDataSourceMode,
  githubFileUrl,
  setGithubFileUrl,
  githubDataMeta,
  googleSheetCsvUrl,
  setGoogleSheetCsvUrl,
  uploadedCsvMeta,
  onCsvLoaded,
  uploadedImages,
  setUploadedImages,
  feedStatus,
  onSyncAndClose,
  onClose
}) {
  const [rawCsvPaste, setRawCsvPaste] = useState('');
  const [parseFeedback, setParseFeedback] = useState('');

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'GoogleSheets-NSE-Template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCsvFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const parsed = parseFlexibleCsvToQuotes(text);
      const count = Object.keys(parsed).length;
      if (count > 0) {
        onCsvLoaded(parsed, { fileName: file.name, count, time: new Date().toLocaleTimeString('en-IN') });
        setParseFeedback(`Parsed ${count} stocks from "${file.name}" and updated dashboard!`);
      } else {
        setParseFeedback('Could not detect valid Symbol + Price columns in CSV. Check header format.');
      }
    };
    reader.readAsText(file);
  };

  const handleApplyPastedCsv = () => {
    const parsed = parseFlexibleCsvToQuotes(rawCsvPaste);
    const count = Object.keys(parsed).length;
    if (count > 0) {
      onCsvLoaded(parsed, {
        fileName: 'Pasted Google Sheet Rows',
        count,
        time: new Date().toLocaleTimeString('en-IN')
      });
      setParseFeedback(`Parsed ${count} stocks from pasted Google Sheet rows!`);
    } else {
      setParseFeedback('Please paste at least 1 row with Symbol and Price (e.g. BANKBARODA, 291.25).');
    }
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setUploadedImages((prev) => [
          {
            name: file.name,
            dataUrl: String(ev.target?.result || ''),
            uploadedAt: new Date().toLocaleTimeString('en-IN')
          },
          ...prev
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xl my-auto">
        <div className="flex items-start justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-cyan-400" />
              GitHub Live Data Sync, Google Sheets CSV &amp; Image Upload
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Fetches the latest NSE snapshot directly from your GitHub file with automatic cache-busting, plus optional CSV or chart uploads.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Source Mode Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {[
            { id: 'github_file', label: 'GitHub Live JSON' },
            { id: 'auto', label: 'Auto (GitHub + Sheet)' },
            { id: 'google_csv', label: 'Google Sheet URL' },
            { id: 'uploaded_csv', label: 'Uploaded CSV File' }
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setDataSourceMode(m.id)}
              className={`py-2 px-2 rounded-xl font-semibold border ${
                dataSourceMode === m.id
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* 1. Primary GitHub Data File Connector */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <Globe className="w-4 h-4" />
              Primary Source: GitHub Live JSON File (Auto-converts /blob/ links to raw)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setGithubFileUrl(DEFAULT_GITHUB_DATA_URL);
                  setDataSourceMode('github_file');
                }}
                className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-semibold"
              >
                Reset Default
              </button>
              <a
                href={GITHUB_REPO_BLOB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold"
              >
                <span>Open on GitHub</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
          <input
            type="text"
            value={githubFileUrl}
            onChange={(e) => setGithubFileUrl(e.target.value)}
            placeholder={DEFAULT_GITHUB_DATA_URL}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-cyan-300"
          />
          {githubDataMeta && (
            <div className="text-[11px] text-emerald-400 flex flex-wrap items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>
                Connected: {githubDataMeta.stockCount} NSE stocks • Updated {githubDataMeta.fetchedAt}
                {githubDataMeta.lastTradingDate ? ` (Session ${githubDataMeta.lastTradingDate})` : ''}
              </span>
            </div>
          )}
        </div>

        {/* 2. Google Sheets CSV File Upload & Direct Paste */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4" />
              Optional Override: Upload Google Sheets CSV File or Paste Rows
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadSampleCsv}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Sample CSV</span>
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload .CSV</span>
                <input type="file" accept=".csv,.tsv,.txt" onChange={handleCsvFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex gap-2">
            <textarea
              rows={2}
              value={rawCsvPaste}
              onChange={(e) => setRawCsvPaste(e.target.value)}
              placeholder={`Paste rows directly from Google Sheets (e.g.):\nSymbol, LTP, PrevClose, Volume, OI%, PCR\nBANKBARODA, 291.25, 277.12, 42850000, 16.4, 1.38`}
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-[11px] font-mono text-emerald-200 placeholder-slate-500"
            />
            <button
              onClick={handleApplyPastedCsv}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold self-end"
            >
              Apply Rows
            </button>
          </div>

          {uploadedCsvMeta && (
            <div className="text-[11px] text-emerald-400 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              Active CSV: {uploadedCsvMeta.fileName} ({uploadedCsvMeta.count} tickers @ {uploadedCsvMeta.time})
            </div>
          )}
        </div>

        {/* 3. Google Sheets Published Link */}
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-slate-300">
            Optional Google Sheets URL (Auto-converts /edit, /pubhtml, or /pub?output=csv)
          </label>
          <input
            type="text"
            value={googleSheetCsvUrl}
            onChange={(e) => setGoogleSheetCsvUrl(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/.../edit or .../pub?output=csv"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-emerald-300"
          />
        </div>

        {/* 4. Image Upload Option */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-violet-500/30 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4" />
              Upload Chart / Option-Chain Image (PNG, JPG, WebP)
            </span>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Image</span>
              <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          {uploadedImages.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pt-1">
              {uploadedImages.map((img, idx) => (
                <div key={idx} className="relative shrink-0">
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="w-16 h-16 object-cover rounded-lg border border-slate-700"
                  />
                  <button
                    onClick={() => setUploadedImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-rose-600 text-white"
                    title="Remove image"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {parseFeedback && (
          <div className="p-2 rounded-lg bg-cyan-950/50 border border-cyan-500/40 text-xs text-cyan-200">
            {parseFeedback}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          <span className="text-[11px] text-slate-400">{feedStatus.label}</span>
          <button
            onClick={onSyncAndClose}
            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
          >
            Save &amp; Sync Now
          </button>
        </div>
      </div>
    </div>
  );
}