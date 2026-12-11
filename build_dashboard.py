#!/usr/bin/env python3
"""
Injects TradingView Lightweight Charts™ (100% local, zero external CDN) and
the latest market_data.json into dashboard_template.html to produce:
1. Standalone local web app (`index.html`) with built-in financial theme tokens.
2. Antigravity HTML artifact (`nse_trading_dashboard.html`) using pure host semantic variables.
"""

import json
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMPLATE_FILE = os.path.join(BASE_DIR, "dashboard_template.html")
DATA_FILE = os.path.join(BASE_DIR, "market_data.json")
LWC_FILE = os.path.join(BASE_DIR, "lightweight-charts.min.js")
OUT_INDEX = os.path.join(BASE_DIR, "index.html")
DATA_PLACEHOLDER = "/*__EMBEDDED_NSE_DATA__*/null"
LWC_PLACEHOLDER = "/*__TRADINGVIEW_LIGHTWEIGHT_CHARTS__*/"

STANDALONE_THEME_CSS = """  <style id="standalone-theme">
    :root {
      --background: #0b1117;
      --content: #0f1720;
      --card: #121b26;
      --sidebar: #162130;
      --border: #253447;
      --card-border: #1e2c3d;
      --foreground: #e6edf5;
      --muted-foreground: #8fa3b8;
      --placeholder: #6b7f94;
      --primary: #2f81f7;
      --primary-foreground: #ffffff;
      --secondary: #1e2c3d;
      --secondary-foreground: #e6edf5;
      --accent: #388bfd;
      --link: #58a6ff;
      --success: #2ea043;
      --warning: #d29922;
      --error: #f85149;
      --chart-1: #3b82f6;
      --chart-2: #10b981;
      --chart-3: #f59e0b;
      --chart-4: #06b6d4;
      --chart-5: #ec4899;
      --chart-6: #6366f1;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --background: #f4f7fa;
        --content: #ffffff;
        --card: #ffffff;
        --sidebar: #eef3f8;
        --border: #d5e0ec;
        --card-border: #e3ebf3;
        --foreground: #0f172a;
        --muted-foreground: #526378;
        --placeholder: #7a8b9f;
        --primary: #1d4ed8;
        --primary-foreground: #ffffff;
        --secondary: #e2e8f0;
        --secondary-foreground: #0f172a;
        --accent: #2563eb;
        --link: #1d4ed8;
        --success: #15803d;
        --warning: #b45309;
        --error: #dc2626;
        --chart-1: #2563eb;
        --chart-2: #059669;
        --chart-3: #d97706;
        --chart-4: #0891b2;
        --chart-5: #db2777;
        --chart-6: #4f46e5;
      }
    }
  </style>
"""


def build(targets=None):
    with open(TEMPLATE_FILE, "r", encoding="utf-8") as fp:
        html = fp.read()
    if DATA_PLACEHOLDER not in html:
        raise RuntimeError(f"Placeholder {DATA_PLACEHOLDER!r} not found in {TEMPLATE_FILE}")

    with open(DATA_FILE, "r", encoding="utf-8") as fp:
        raw_json = fp.read().strip()

    lwc_js = ""
    if os.path.exists(LWC_FILE):
        with open(LWC_FILE, "r", encoding="utf-8") as fp:
            lwc_js = fp.read().replace("</script>", "<\\/script>")

    parsed = json.loads(raw_json)
    safe_json = raw_json.replace("</", "<\\/")
    rendered_artifact = html.replace(LWC_PLACEHOLDER, lwc_js, 1).replace(DATA_PLACEHOLDER, safe_json, 1)
    rendered_standalone = rendered_artifact.replace("  <style>", STANDALONE_THEME_CSS + "  <style>", 1)

    out_paths = targets or [OUT_INDEX]
    for path in out_paths:
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        is_artifact = ".gemini/jetski/brain/" in path
        content = rendered_artifact if is_artifact else rendered_standalone
        with open(path, "w", encoding="utf-8") as fp:
            fp.write(content)
        print(
            f"[BUILT {'ARTIFACT' if is_artifact else 'STANDALONE'}] {path} "
            f"({os.path.getsize(path)/1024:.1f} KB) — {parsed['meta']['stockCount']} NSE stocks, "
            f"{len(parsed['sectors'])} sectors, updated {parsed['meta']['fetchedAt']}"
        )


if __name__ == "__main__":
    targets = sys.argv[1:] if len(sys.argv) > 1 else [OUT_INDEX]
    build(targets)
