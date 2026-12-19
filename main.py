import io
import json
import os
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
import requests
import numpy as np
import pandas as pd
import pandas_ta as ta
import yfinance as yf
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from backtesting import Backtest, Strategy
from backtesting.lib import crossover

BASE_DIR = Path(__file__).resolve().parent
if os.environ.get("VERCEL"):
    DB_PATH = Path("/tmp/market_data.db")
else:
    DB_PATH = BASE_DIR / "market_data.db"

app = FastAPI(title="India Markets Terminal")
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")

# ---------------------------------------------------------
# 1. SQLITE DATABASE SETUP (Watchlist & Drawings)
# ---------------------------------------------------------
def init_db():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS watchlist (
                symbol TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                exchange TEXT NOT NULL,
                added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS drawings (
                id TEXT PRIMARY KEY,
                symbol TEXT NOT NULL,
                tf TEXT NOT NULL,
                overlay_json TEXT NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS alerts (
                id TEXT PRIMARY KEY,
                symbol TEXT NOT NULL,
                condition TEXT NOT NULL,
                target_value REAL NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                triggered_at TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS paper_account (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                cash REAL NOT NULL DEFAULT 1000000.0,
                starting_balance REAL NOT NULL DEFAULT 1000000.0
            )
        """)
        conn.execute("INSERT OR IGNORE INTO paper_account (id, cash, starting_balance) VALUES (1, 1000000.0, 1000000.0)")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS paper_positions (
                symbol TEXT PRIMARY KEY,
                qty INTEGER NOT NULL,
                avg_price REAL NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS paper_trades (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                symbol TEXT NOT NULL,
                side TEXT NOT NULL,
                qty INTEGER NOT NULL,
                price REAL NOT NULL,
                pnl REAL,
                executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        # Seed default indices if watchlist is empty
        count = conn.execute("SELECT COUNT(*) FROM watchlist").fetchone()[0]
        if count == 0:
            defaults = [
                ("^NSEI", "NIFTY 50", "NSE"),
                ("^BSESN", "BSE SENSEX", "BSE"),
                ("^CNXMIDCAP", "NIFTY MIDCAP", "NSE"),
                ("^NSEBANK", "BANK NIFTY", "NSE"),
            ]
            conn.executemany(
                "INSERT OR IGNORE INTO watchlist (symbol, name, exchange) VALUES (?, ?, ?)",
                defaults
            )

init_db()

# ---------------------------------------------------------
# 2. NSE & BSE SYMBOL SEARCH
# ---------------------------------------------------------
SYMBOLS_CACHE = []

def load_all_symbols():
    global SYMBOLS_CACHE
    if SYMBOLS_CACHE:
        return SYMBOLS_CACHE

    combined = []
    # Load NSE list
    try:
        resp = requests.get(
            "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv",
            headers={"User-Agent": "Mozilla/5.0"},
            timeout=10
        )
        df_nse = pd.read_csv(io.StringIO(resp.text))
        df_nse.columns = df_nse.columns.str.strip()
        for _, row in df_nse.iterrows():
            sym = str(row["SYMBOL"]).strip()
            name = str(row["NAME OF COMPANY"]).strip()
            combined.append({"symbol": f"{sym}.NS", "short": sym, "name": name, "exchange": "NSE"})
    except Exception:
        fallback = [("RELIANCE", "Reliance Industries Ltd"), ("TCS", "Tata Consultancy Services"),
                    ("HDFCBANK", "HDFC Bank Ltd"), ("INFY", "Infosys Ltd"), ("SBIN", "State Bank of India")]
        for sym, name in fallback:
            combined.append({"symbol": f"{sym}.NS", "short": sym, "name": name, "exchange": "NSE"})

    # Load BSE list (using bseindia if installed, else mirror major NSE stocks as .BO)
    try:
        import bseindia
        df_bse = bseindia.all_listed_securities()
        for _, row in df_bse.iterrows():
            sym = str(row.get("symbol", "")).strip()
            if not sym:
                continue
            name = str(row.get("security_name", sym)).strip()
            combined.append({"symbol": f"{sym}.BO", "short": sym, "name": name, "exchange": "BSE"})
    except Exception:
        for item in list(combined):
            if item["exchange"] == "NSE":
                combined.append({
                    "symbol": f"{item['short']}.BO",
                    "short": item["short"],
                    "name": item["name"],
                    "exchange": "BSE"
                })

    SYMBOLS_CACHE = combined
    return SYMBOLS_CACHE

@app.get("/")
def serve_home():
    return FileResponse(str(BASE_DIR / "static" / "index.html"))

@app.get("/api/search")
def search_stocks(q: str = "", exchange: str = "ALL"):
    q = q.strip().lower()
    ex = exchange.upper()
    symbols = load_all_symbols()
    if ex in ("NSE", "BSE"):
        symbols = [s for s in symbols if s["exchange"] == ex]
    if not q:
        return symbols[:20]
    return [s for s in symbols if q in s["short"].lower() or q in s["name"].lower()][:25]

# ---------------------------------------------------------
# 3. WATCHLIST API (SQLite)
# ---------------------------------------------------------
class WatchlistItem(BaseModel):
    symbol: str
    name: str
    exchange: str = "NSE"

@app.get("/api/watchlist")
def get_watchlist():
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute("SELECT symbol, name, exchange FROM watchlist ORDER BY added_at ASC").fetchall()
        return [dict(r) for r in rows]

@app.post("/api/watchlist")
def add_to_watchlist(item: WatchlistItem):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO watchlist (symbol, name, exchange) VALUES (?, ?, ?)",
            (item.symbol, item.name, item.exchange)
        )
    return {"status": "saved", "symbol": item.symbol}

@app.delete("/api/watchlist/{symbol}")
def remove_from_watchlist(symbol: str):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("DELETE FROM watchlist WHERE symbol = ?", (symbol,))
    return {"status": "deleted", "symbol": symbol}

# ---------------------------------------------------------
# 4. DRAWINGS API (SQLite)
# ---------------------------------------------------------
class DrawingPayload(BaseModel):
    id: str
    symbol: str
    tf: str
    overlay: dict

@app.get("/api/drawings/{symbol}")
def get_drawings(symbol: str, tf: str = "1D"):
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT id, overlay_json FROM drawings WHERE symbol = ? AND tf = ?",
            (symbol, tf)
        ).fetchall()
        return [{"id": r["id"], "overlay": json.loads(r["overlay_json"])} for r in rows]

@app.post("/api/drawings")
def save_drawing(payload: DrawingPayload):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO drawings (id, symbol, tf, overlay_json) VALUES (?, ?, ?, ?)",
            (payload.id, payload.symbol, payload.tf, json.dumps(payload.overlay))
        )
    return {"status": "saved", "id": payload.id}

@app.delete("/api/drawings/item/{drawing_id}")
def delete_single_drawing(drawing_id: str):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("DELETE FROM drawings WHERE id = ?", (drawing_id,))
    return {"status": "deleted", "id": drawing_id}

@app.delete("/api/drawings/{symbol}")
def clear_drawings(symbol: str, tf: str = "1D"):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("DELETE FROM drawings WHERE symbol = ? AND tf = ?", (symbol, tf))
    return {"status": "cleared", "symbol": symbol}

# ---------------------------------------------------------
# 5. OVERVIEW & CHART DATA
# ---------------------------------------------------------
@app.get("/api/overview")
def get_market_overview():
    indices = {"NIFTY 50": "^NSEI", "BSE SENSEX": "^BSESN", "NIFTY MIDCAP": "^CNXMIDCAP", "BANK NIFTY": "^NSEBANK"}
    index_results = []
    for label, ticker in indices.items():
        try:
            hist = yf.Ticker(ticker).history(period="5d")
            if len(hist) >= 2:
                last, prev = float(hist["Close"].iloc[-1]), float(hist["Close"].iloc[-2])
                chg = last - prev
                index_results.append({
                    "name": label, "symbol": ticker,
                    "price": round(last, 2), "chg": round(chg, 2), "pct": round((chg / prev) * 100, 2)
                })
        except Exception:
            continue

    sample = ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS", "SBIN.NS", "ITC.NS", "LT.NS"]
    gainers = []
    try:
        data = yf.download(sample, period="2d", group_by="ticker", progress=False)
        for sym in sample:
            if sym in data and len(data[sym].dropna()) >= 2:
                last = float(data[sym]["Close"].dropna().iloc[-1])
                prev = float(data[sym]["Close"].dropna().iloc[-2])
                chg = last - prev
                gainers.append({
                    "symbol": sym, "short": sym.replace(".NS", ""),
                    "price": round(last, 2), "chg": round(chg, 2), "pct": round((chg / prev) * 100, 2)
                })
        gainers.sort(key=lambda x: x["pct"], reverse=True)
    except Exception:
        pass
    return {"indices": index_results, "top_gainers": gainers[:6]}

# Maps requested interval -> (yfinance period, yfinance base interval, pandas resample rule or None)
TF_MAP = {
    "1m":  ("5d",  "1m",  None),
    "2m":  ("1mo", "2m",  None),
    "3m":  ("5d",  "1m",  "3min"),
    "5m":  ("1mo", "5m",  None),
    "10m": ("1mo", "5m",  "10min"),
    "15m": ("1mo", "15m", None),
    "30m": ("1mo", "30m", None),
    "45m": ("1mo", "15m", "45min"),
    "1h":  ("6mo", "1h",  None),
    "2h":  ("6mo", "1h",  "2h"),
    "3h":  ("6mo", "1h",  "3h"),
    "4h":  ("6mo", "1h",  "4h"),
    "1D":  ("1y",  "1d",  None),
    "1W":  ("5y",  "1wk", None),
    "1M":  ("max", "1mo", None),
    "3M":  ("max", "3mo", None),
    "6M":  ("max", "1mo", "6ME"),
    "12M": ("max", "1mo", "12ME"),
}

RANGE_MAP = {
    "1D":  ("1d",  "5m",  None),
    "5D":  ("5d",  "15m", None),
    "1M":  ("1mo", "1h",  None),
    "3M":  ("3mo", "1d",  None),
    "6M":  ("6mo", "1d",  None),
    "YTD": ("ytd", "1d",  None),
    "1Y":  ("1y",  "1d",  None),
    "5Y":  ("5y",  "1wk", None),
    "ALL": ("max", "1mo", None),
}


def _fetch_ohlcv(symbol: str, tf: str = "1D", range_key: str = "") -> pd.DataFrame:
    """Fetch and optionally resample OHLCV bars for a symbol."""
    period, interval, resample_rule = (
        RANGE_MAP[range_key.upper()]
        if range_key and range_key.upper() in RANGE_MAP
        else TF_MAP.get(tf, ("1y", "1d", None))
    )
    df = yf.Ticker(symbol).history(period=period, interval=interval, auto_adjust=False)
    if df.empty:
        raise HTTPException(status_code=404, detail=f"No data found for {symbol}")
    if resample_rule:
        df = df.resample(resample_rule).agg({
            "Open": "first",
            "High": "max",
            "Low": "min",
            "Close": "last",
            "Volume": "sum",
        }).dropna(subset=["Open", "High", "Low", "Close"])
    if df.empty:
        raise HTTPException(status_code=404, detail="No bars after resampling")
    return df


@app.get("/api/chart/{symbol}")
def get_chart_data(symbol: str, tf: str = "1D", range_key: str = ""):
    try:
        df = _fetch_ohlcv(symbol, tf, range_key).reset_index()
        date_col = "Datetime" if "Datetime" in df.columns else "Date"

        bars = [
            {
                "timestamp": int(pd.to_datetime(r[date_col]).timestamp() * 1000),
                "open": round(float(r["Open"]), 2),
                "high": round(float(r["High"]), 2),
                "low": round(float(r["Low"]), 2),
                "close": round(float(r["Close"]), 2),
                "volume": float(r["Volume"]) if pd.notna(r["Volume"]) else 0,
            }
            for _, r in df.iterrows()
        ]
        last = bars[-1]
        prev = bars[-2] if len(bars) > 1 else last
        chg = last["close"] - prev["close"]
        return {
            "symbol": symbol,
            "tf": tf,
            "summary": {
                "price": last["close"],
                "chg": round(chg, 2),
                "pct": round((chg / prev["close"]) * 100, 2) if prev["close"] else 0,
                "volume": int(last["volume"]),
            },
            "bars": bars,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _build_alligator(c: pd.Series) -> pd.DataFrame:
    return pd.DataFrame({
        "Jaw": ta.rma(c, length=13).shift(8),
        "Teeth": ta.rma(c, length=8).shift(5),
        "Lips": ta.rma(c, length=5).shift(3),
    })


def _build_bbp(h: pd.Series, l: pd.Series, c: pd.Series) -> pd.DataFrame:
    ema13 = ta.ema(c, length=13)
    return pd.DataFrame({"Bull": h - ema13, "Bear": l - ema13})


def _build_auto_fib_ret(h: pd.Series, l: pd.Series, idx: pd.Index) -> pd.DataFrame:
    hi, lo = h.max(), l.min()
    diff = hi - lo
    return pd.DataFrame({
        "Fib_0": hi, "Fib_236": hi - 0.236 * diff, "Fib_382": hi - 0.382 * diff,
        "Fib_500": hi - 0.5 * diff, "Fib_618": hi - 0.618 * diff, "Fib_100": lo,
    }, index=idx)


def _build_auto_fib_ext(h: pd.Series, l: pd.Series, idx: pd.Index) -> pd.DataFrame:
    hi, lo = h.max(), l.min()
    diff = hi - lo
    return pd.DataFrame({
        "Ext_1272": hi + 0.272 * diff, "Ext_1618": hi + 0.618 * diff, "Ext_2618": hi + 1.618 * diff,
    }, index=idx)


def _build_ce(h: pd.Series, l: pd.Series, c: pd.Series) -> pd.DataFrame:
    atr22 = ta.atr(h, l, c, length=22)
    return pd.DataFrame({
        "LongExit": h.rolling(22).max() - 3 * atr22,
        "ShortExit": l.rolling(22).min() + 3 * atr22,
    })


def _build_crsi(c: pd.Series) -> pd.Series:
    rsi3 = ta.rsi(c, length=3)
    diff = c.diff()
    streak = (diff.gt(0).astype(int) - diff.lt(0).astype(int)).groupby(
        diff.fillna(0).eq(0).cumsum()
    ).cumsum().astype(float)
    s_rsi = ta.rsi(streak, length=2)
    roc_pct = c.pct_change().rolling(100).apply(lambda x: pd.Series(x).rank(pct=True).iloc[-1] * 100, raw=False)
    return (rsi3 + s_rsi + roc_pct) / 3


def _build_env(c: pd.Series) -> pd.DataFrame:
    ma20 = ta.sma(c, length=20)
    return pd.DataFrame({"Upper": ma20 * 1.05, "Mid": ma20, "Lower": ma20 * 0.95})


def _build_lrc(c: pd.Series) -> pd.DataFrame:
    mid = ta.linreg(c, length=50)
    std = c.rolling(50).std()
    return pd.DataFrame({"Upper": mid + 2 * std, "Mid": mid, "Lower": mid - 2 * std})


def _build_marib(c: pd.Series) -> pd.DataFrame:
    return pd.DataFrame({
        "EMA8": ta.ema(c, 8), "EMA13": ta.ema(c, 13), "EMA21": ta.ema(c, 21),
        "EMA34": ta.ema(c, 34), "EMA55": ta.ema(c, 55),
    })


def _build_pps(h: pd.Series, l: pd.Series, c: pd.Series) -> pd.DataFrame:
    pp = (h.shift(1) + l.shift(1) + c.shift(1)) / 3
    return pd.DataFrame({"P": pp, "R1": 2 * pp - l.shift(1), "S1": 2 * pp - h.shift(1)})


def _build_pmo(c: pd.Series) -> pd.Series:
    roc1 = c.pct_change() * 100
    ema35 = ta.ema(roc1, 35)
    return ta.ema(ema35 * 10, 20) if ema35 is not None else None


def _build_po(c: pd.Series) -> pd.Series:
    ema12, ema26 = ta.ema(c, 12), ta.ema(c, 26)
    return ((ema12 - ema26) / ema26) * 100


def _build_rci(c: pd.Series, length: int = 9) -> pd.Series:
    return c.rolling(length).apply(lambda x: pd.Series(x).corr(pd.Series(range(len(x))), method="spearman") * 100, raw=False)


def _build_zigzag(c: pd.Series) -> pd.Series:
    pivots = [np.nan] * len(c)
    last_p, last_i, trend = c.iloc[0], 0, 0
    for i in range(1, len(c)):
        chg = (c.iloc[i] - last_p) / last_p if last_p else 0
        if trend >= 0 and chg <= -0.05:
            pivots[last_i] = last_p
            last_p, last_i, trend = c.iloc[i], i, -1
        elif trend <= 0 and chg >= 0.05:
            pivots[last_i] = last_p
            last_p, last_i, trend = c.iloc[i], i, 1
        elif (trend == 1 and c.iloc[i] > last_p) or (trend == -1 and c.iloc[i] < last_p):
            last_p, last_i = c.iloc[i], i
    pivots[-1] = c.iloc[-1]
    return pd.Series(pivots, index=c.index).interpolate()


def _build_bbtrend(c: pd.Series) -> pd.Series:
    b20 = ta.bbands(c, length=20, std=2)
    b50 = ta.bbands(c, length=50, std=2)
    if b20 is None or b50 is None:
        return None
    return (abs(b20.iloc[:, 0] - b50.iloc[:, 0]) - abs(b20.iloc[:, 2] - b50.iloc[:, 2])) / b20.iloc[:, 1]


def _build_chop_z(h: pd.Series, l: pd.Series, c: pd.Series) -> pd.Series:
    ema34 = ta.ema(c, length=34)
    range_avg = (h - l).rolling(14).mean().replace(0, np.nan)
    return np.degrees(np.arctan((ema34 - ema34.shift(1)) / range_avg))


def _build_corr(c: pd.Series, tf: str, range_key: str) -> pd.Series:
    try:
        bench = _fetch_ohlcv("^NSEI", tf, range_key)
        bench_close = bench["Close"].reindex(c.index, method="ffill")
        return c.rolling(20).corr(bench_close)
    except Exception:
        return c.rolling(20).corr(c.shift(1))


def _build_moon(idx: pd.Index) -> pd.Series:
    ref = pd.Timestamp("2000-01-06 18:14:00+00:00")
    days = (pd.to_datetime(idx, utc=True) - ref).total_seconds() / 86400.0
    phase = (days % 29.53058867) / 29.53058867
    illumination = (1 - np.cos(2 * np.pi * phase)) * 50.0
    return pd.Series(illumination, index=idx, name="MoonPhase")


def _build_psk(c: pd.Series) -> pd.Series:
    roc = lambda n: c.pct_change(n) * 100
    short_k = roc(10).rolling(10).mean() * 1 + roc(15).rolling(10).mean() * 2 + roc(20).rolling(10).mean() * 3 + roc(30).rolling(15).mean() * 4
    long_k = roc(40).rolling(15).mean() * 1 + roc(65).rolling(15).mean() * 2 + roc(75).rolling(15).mean() * 3 + roc(100).rolling(20).mean() * 4
    return short_k + long_k


def _build_rvoli(c: pd.Series) -> pd.Series:
    std = c.rolling(10).std()
    up_std = np.where(c > c.shift(1), std, 0.0)
    dn_std = np.where(c < c.shift(1), std, 0.0)
    up_ema = pd.Series(up_std, index=c.index).ewm(alpha=1 / 14, adjust=False).mean()
    dn_ema = pd.Series(dn_std, index=c.index).ewm(alpha=1 / 14, adjust=False).mean()
    return 100 * up_ema / (up_ema + dn_ema).replace(0, np.nan)


def _build_tech_rat(c: pd.Series) -> pd.Series:
    s1 = np.where(c > ta.sma(c, 20), 25, -25)
    s2 = np.where(c > ta.ema(c, 50), 25, -25)
    rsi_val = ta.rsi(c, 14)
    s3 = np.where(rsi_val < 30, 25, np.where(rsi_val > 70, -25, 0))
    macd_df = ta.macd(c)
    s4 = np.where(macd_df.iloc[:, 0] > macd_df.iloc[:, 2], 25, -25) if macd_df is not None else 0
    return pd.Series(s1 + s2 + s3 + s4, index=c.index, name="Rating")


def _build_bbma(h: pd.Series, l: pd.Series, c: pd.Series) -> pd.DataFrame | None:
    bb2 = ta.bbands(c, length=20, std=2)
    bb1 = ta.bbands(c, length=20, std=1)
    if bb2 is None or bb1 is None or bb2.shape[1] < 3 or bb1.shape[1] < 3:
        return None
    bb_low, bb_mid, bb_up = bb2.iloc[:, 0], bb2.iloc[:, 1], bb2.iloc[:, 2]
    dev1_low, dev1_up = bb1.iloc[:, 0], bb1.iloc[:, 2]

    ma5_h = ta.wma(h, length=5)
    ma10_h = ta.wma(h, length=10)
    ma5_l = ta.wma(l, length=5)
    ma10_l = ta.wma(l, length=10)
    ema50 = ta.ema(c, length=50)

    # Signal flags (price anchor when triggered, NaN otherwise)
    csd_up = np.where((c > ma5_h) & (c.shift(1) <= ma5_h.shift(1)), l, np.nan)
    csd_dn = np.where((c < ma5_l) & (c.shift(1) >= ma5_l.shift(1)), h, np.nan)
    ext_up = np.where((ma5_l < bb_low) & (ma5_l.shift(1) >= bb_low.shift(1)), l, np.nan)
    ext_dn = np.where((ma5_h > bb_up) & (ma5_h.shift(1) <= bb_up.shift(1)), h, np.nan)
    mom_up = np.where(c > bb_up, h, np.nan)
    mom_dn = np.where(c < bb_low, l, np.nan)
    frac_up = np.where(h == h.rolling(5, center=True).max(), h, np.nan)
    frac_dn = np.where(l == l.rolling(5, center=True).min(), l, np.nan)

    return pd.DataFrame({
        "Mid_BB": bb_mid,
        "Top_BB": bb_up,
        "Low_BB": bb_low,
        "Dev1_Top": dev1_up,
        "Dev1_Low": dev1_low,
        "Dev2_Top": bb_up,
        "Dev2_Low": bb_low,
        "MAHI_5": ma5_h,
        "MAHI_10": ma10_h,
        "MALO_5": ma5_l,
        "MALO_10": ma10_l,
        "EMA_50": ema50,
        "CSD_Up": csd_up,
        "CSD_Down": csd_dn,
        "Extreme_Up": ext_up,
        "Extreme_Down": ext_dn,
        "Momentum_Up": mom_up,
        "Momentum_Down": mom_dn,
        "Fractal_Up": frac_up,
        "Fractal_Down": frac_dn,
    }, index=c.index)


def _build_bbma_momentum(c: pd.Series) -> pd.DataFrame | None:
    bb2 = ta.bbands(c, length=20, std=2)
    ema50 = ta.ema(c, length=50)
    if bb2 is None or bb2.shape[1] < 2 or ema50 is None:
        return None
    bb_mid = bb2.iloc[:, 1]
    return pd.DataFrame({
        "Trend_Spread": (c - ema50) + (c - bb_mid),
        "Zero_Line": 0.0,
    }, index=c.index)


@app.get("/api/indicator/{symbol}")
def get_indicator(symbol: str, name: str, tf: str = "1D", range_key: str = ""):
    """Universal copyright-safe indicator engine using MIT-licensed pandas-ta."""
    df = _fetch_ohlcv(symbol, tf, range_key)
    key = name.lower()
    o, h, l, c, v = df["Open"], df["High"], df["Low"], df["Close"], df["Volume"]

    builders = {
        "ad": lambda: ta.ad(h, l, c, v),
        "alma": lambda: ta.alma(c, length=9),
        "aroon": lambda: ta.aroon(h, l, length=14),
        "aroon_osc": lambda: (lambda a: a.iloc[:, 2] if a is not None and a.shape[1] >= 3 else None)(ta.aroon(h, l, length=14)),
        "adx": lambda: ta.adx(h, l, c, length=14),
        "atr": lambda: ta.atr(h, l, c, length=14),
        "bop": lambda: ta.bop(o, h, l, c),
        "bb_pctb": lambda: (lambda b: b.iloc[:, 4] if b is not None and b.shape[1] >= 5 else None)(ta.bbands(c, length=20, std=2)),
        "bbw": lambda: (lambda b: b.iloc[:, 3] if b is not None and b.shape[1] >= 4 else None)(ta.bbands(c, length=20, std=2)),
        "ch_osc": lambda: ta.adosc(h, l, c, v, fast=3, slow=10),
        "cmf": lambda: ta.cmf(h, l, c, v, length=20),
        "cmo": lambda: ta.cmo(c, length=14),
        "chop": lambda: ta.chop(h, l, c, length=14),
        "copp": lambda: ta.coppock(c),
        "dpo": lambda: ta.dpo(c, length=20),
        "dc": lambda: ta.donchian(h, l, lower_length=20, upper_length=20),
        "dema": lambda: ta.dema(c, length=20),
        "efi": lambda: ta.efi(c, v, length=13),
        "fish": lambda: ta.fisher(h, l, length=9),
        "hma": lambda: ta.hma(c, length=20),
        "ichi": lambda: ta.ichimoku(h, l, c)[0],
        "kama": lambda: ta.kama(c, length=10),
        "kc": lambda: ta.kc(h, l, c, length=20),
        "kvo": lambda: ta.kvo(h, l, c, v),
        "kst": lambda: ta.kst(c),
        "lsma": lambda: ta.linreg(c, length=14),
        "mass": lambda: ta.massi(h, l),
        "mcg": lambda: ta.mcgd(c, length=10),
        "med": lambda: (h + l) / 2,
        "mfi": lambda: ta.mfi(h, l, c, v, length=14),
        "nvi": lambda: ta.nvi(c, v),
        "po": lambda: _build_po(c),
        "pvi": lambda: ta.pvi(c, v, length=min(255, max(2, len(c) - 2))),
        "pvo": lambda: ta.pvo(v),
        "pvt": lambda: ta.pvt(c, v),
        "rvi": lambda: ta.rvi(c, h, l, length=14),
        "smi_ind": lambda: ta.smi(c),
        "smi_osc": lambda: (lambda s: s.iloc[:, 2] if s is not None and s.shape[1] >= 3 else None)(ta.smi(c)),
        "smma": lambda: ta.rma(c, length=14),
        "stoch_rsi": lambda: ta.stochrsi(c),
        "supertrend": lambda: (lambda st: st.iloc[:, 0] if st is not None else None)(ta.supertrend(h, l, c, length=10, multiplier=3)),
        "tema": lambda: ta.tema(c, length=20),
        "tsi": lambda: ta.tsi(c),
        "ulcer": lambda: ta.ui(c, length=14),
        "uo": lambda: ta.uo(h, l, c),
        "vortex": lambda: ta.vortex(h, l, c, length=14),
        "vwma": lambda: ta.vwma(c, v, length=20),
        "wma": lambda: ta.wma(c, length=20),
        "alligator": lambda: _build_alligator(c),
        "adr": lambda: (h - l).rolling(14).mean(),
        "bbp": lambda: _build_bbp(h, l, c),
        # --- Additional Trend, Volatility, Volume & Pattern Indicators ---
        "auto_fib_ret": lambda: _build_auto_fib_ret(h, l, df.index),
        "auto_fib_ext": lambda: _build_auto_fib_ext(h, l, df.index),
        "cks": lambda: ta.cksp(h, l, c),
        "ce": lambda: _build_ce(h, l, c),
        "crsi": lambda: _build_crsi(c),
        "env": lambda: _build_env(c),
        "hv": lambda: np.log(c / c.shift(1)).rolling(10).std() * np.sqrt(252) * 100,
        "lrc": lambda: _build_lrc(c),
        "marib": lambda: _build_marib(c),
        "netv": lambda: pd.Series(np.where(c >= o, v, -v), index=df.index, name="NetVol"),
        "perf": lambda: ((c / c.iloc[0]) - 1) * 100,
        "pps": lambda: _build_pps(h, l, c),
        "pmo": lambda: _build_pmo(c),
        "rci": lambda: _build_rci(c),
        "stoch_mi": lambda: ta.smi(c),
        "twap": lambda: ((o + h + l + c) / 4).expanding().mean(),
        "vstop": lambda: c - 2 * ta.atr(h, l, c, length=20),
        "fractal": lambda: pd.DataFrame({
            "HighFractal": h[(h == h.rolling(5, center=True).max())],
            "LowFractal": l[(l == l.rolling(5, center=True).min())],
        }, index=df.index),
        "wcci": lambda: pd.DataFrame({"CCI14": ta.cci(h, l, c, length=14), "CCI6": ta.cci(h, l, c, length=6)}),
        "zigzag": lambda: _build_zigzag(c),
        "bbtrend": lambda: _build_bbtrend(c),
        "vol24": lambda: v.rolling(24).sum(),
        "vwap_auto": lambda: ((h + l + c) / 3 * v).cumsum() / v.cumsum(),
        "vdelta": lambda: v * ((c - l) - (h - c)) / (h - l).replace(0, np.nan),
        # --- Remaining 17 Indicators ---
        "adl": lambda: pd.Series(np.where(c > c.shift(1), 1, np.where(c < c.shift(1), -1, 0)), index=df.index).cumsum(),
        "adr_r": lambda: (c > c.shift(1)).rolling(14).sum() / (c < c.shift(1)).rolling(14).sum().replace(0, np.nan),
        "adr_b": lambda: pd.Series(np.where(c > o, 1, np.where(c < o, -1, 0)), index=df.index),
        "bbars": lambda: (lambda bb: bb.iloc[:, [0, 1, 2]] if bb is not None and bb.shape[1] >= 3 else None)(ta.bbands(c, length=20, std=2)),
        "chop_z": lambda: _build_chop_z(h, l, c),
        "corr": lambda: _build_corr(c, tf, range_key),
        "cvi": lambda: pd.Series(np.where(c > c.shift(1), v, np.where(c < c.shift(1), -v, 0)), index=df.index).cumsum(),
        "moon": lambda: _build_moon(df.index),
        "mtpc": lambda: pd.DataFrame({"HTF_High": h.rolling(5).max(), "HTF_Mid": c.rolling(5).mean(), "HTF_Low": l.rolling(5).min()}, index=df.index),
        "psk": lambda: _build_psk(c),
        "rcirib": lambda: pd.DataFrame({"RCI9": _build_rci(c, 9), "RCI26": _build_rci(c, 26), "RCI52": _build_rci(c, 52)}, index=df.index),
        "rvoli": lambda: _build_rvoli(c),
        "rvol": lambda: v / v.rolling(20).mean().replace(0, np.nan),
        "rb_knox": lambda: pd.DataFrame({"MOM20": c.diff(20), "RSI14": ta.rsi(c, length=14)}, index=df.index),
        "rsidiv": lambda: (lambda r: pd.DataFrame({"RSI": r, "RSI_MA": r.rolling(14).mean()}, index=df.index))(ta.rsi(c, length=14)),
        "tech_rat": lambda: _build_tech_rat(c),
        "tsi_tr": lambda: c.rolling(14).corr(pd.Series(np.arange(len(c)), index=df.index)),
        "bbma": lambda: _build_bbma(h, l, c),
        "bbma_momentum": lambda: _build_bbma_momentum(c),
    }

    if key not in builders:
        raise HTTPException(status_code=400, detail=f"Indicator '{name}' is not supported yet.")

    res = builders[key]()
    if res is None:
        raise HTTPException(status_code=404, detail="Indicator returned empty data")

    # Normalize Series or DataFrame into multi-line series JSON
    out_df = res.to_frame(name=key.upper()) if isinstance(res, pd.Series) else res.copy()
    out_df = out_df.iloc[:len(df)].copy()
    out_df.index = df.index
    series_names = [str(col) for col in out_df.columns]

    timestamps = [int(pd.to_datetime(ts).timestamp() * 1000) for ts in df.index]
    rows = []
    for ts_ms, (_, row) in zip(timestamps, out_df.iterrows()):
        vals = {
            str(col): (round(float(row[col]), 4) if pd.notna(row[col]) and np.isfinite(row[col]) else None)
            for col in out_df.columns
        }
        rows.append({"timestamp": ts_ms, "values": vals})

    return {"symbol": symbol, "indicator": key.upper(), "lines": series_names, "rows": rows}


# ---------------------------------------------------------
# 6. STRATEGY BACKTESTING ENGINE (backtesting.py + pandas-ta)
# ---------------------------------------------------------
class StrategyRequest(BaseModel):
    symbol: str
    tf: str = "1D"
    range_key: str = ""
    strategy: str = "SMA Crossover"
    capital: float = 1000000.0
    commission: float = 0.001
    params: dict = Field(default_factory=dict)


def _safe_num(val, digits: int = 2) -> float:
    return round(float(val), digits) if pd.notna(val) and np.isfinite(val) else 0.0


def _build_strategy_class(strat_key: str, params: dict):
    """Build a parameterized backtesting.Strategy subclass for the requested strategy."""
    if strat_key in ("sma_crossover", "sma"):
        fast = int(params.get("fast", 20))
        slow = int(params.get("slow", 50))

        class SmaCross(Strategy):
            def init(self):
                self.s1 = self.I(lambda x: ta.sma(pd.Series(x), length=fast).to_numpy() if ta.sma(pd.Series(x), length=fast) is not None else np.full(len(x), np.nan), self.data.Close)
                self.s2 = self.I(lambda x: ta.sma(pd.Series(x), length=slow).to_numpy() if ta.sma(pd.Series(x), length=slow) is not None else np.full(len(x), np.nan), self.data.Close)

            def next(self):
                if crossover(self.s1, self.s2) and not self.position:
                    self.buy()
                elif crossover(self.s2, self.s1) and self.position:
                    self.position.close()

        return SmaCross

    if strat_key in ("ema_crossover", "ema"):
        fast = int(params.get("fast", 12))
        slow = int(params.get("slow", 26))

        class EmaCross(Strategy):
            def init(self):
                self.e1 = self.I(lambda x: ta.ema(pd.Series(x), length=fast).to_numpy() if ta.ema(pd.Series(x), length=fast) is not None else np.full(len(x), np.nan), self.data.Close)
                self.e2 = self.I(lambda x: ta.ema(pd.Series(x), length=slow).to_numpy() if ta.ema(pd.Series(x), length=slow) is not None else np.full(len(x), np.nan), self.data.Close)

            def next(self):
                if crossover(self.e1, self.e2) and not self.position:
                    self.buy()
                elif crossover(self.e2, self.e1) and self.position:
                    self.position.close()

        return EmaCross

    if strat_key in ("rsi_mean_reversion", "rsi"):
        length = int(params.get("length", 14))
        oversold = float(params.get("oversold", 30))
        overbought = float(params.get("overbought", 70))

        class RsiReversion(Strategy):
            def init(self):
                self.rsi = self.I(lambda x: ta.rsi(pd.Series(x), length=length).to_numpy() if ta.rsi(pd.Series(x), length=length) is not None else np.full(len(x), np.nan), self.data.Close)

            def next(self):
                val = self.rsi[-1]
                if np.isnan(val):
                    return
                if val < oversold and not self.position:
                    self.buy()
                elif val > overbought and self.position:
                    self.position.close()

        return RsiReversion

    if strat_key in ("macd_signal_cross", "macd"):
        fast = int(params.get("fast", 12))
        slow = int(params.get("slow", 26))
        signal = int(params.get("signal", 9))

        class MacdCross(Strategy):
            def init(self):
                def _macd_col(x, col_idx):
                    m = ta.macd(pd.Series(x), fast=fast, slow=slow, signal=signal)
                    return m.iloc[:, col_idx].to_numpy() if m is not None else np.full(len(x), np.nan)

                self.macd_line = self.I(lambda x: _macd_col(x, 0), self.data.Close)
                self.sig_line = self.I(lambda x: _macd_col(x, 2), self.data.Close)

            def next(self):
                if crossover(self.macd_line, self.sig_line) and not self.position:
                    self.buy()
                elif crossover(self.sig_line, self.macd_line) and self.position:
                    self.position.close()

        return MacdCross

    if strat_key in ("bollinger_band_breakout", "bollinger_breakout", "bb_breakout"):
        length = int(params.get("length", 20))
        std = float(params.get("std", 2.0))

        class BollingerBreakout(Strategy):
            def init(self):
                def _bb_col(x, col_idx):
                    b = ta.bbands(pd.Series(x), length=length, std=std)
                    return b.iloc[:, col_idx].to_numpy() if b is not None else np.full(len(x), np.nan)

                self.bbm = self.I(lambda x: _bb_col(x, 1), self.data.Close)
                self.bbu = self.I(lambda x: _bb_col(x, 2), self.data.Close)

            def next(self):
                if np.isnan(self.bbu[-1]) or np.isnan(self.bbm[-1]):
                    return
                if self.data.Close[-1] > self.bbu[-1] and not self.position:
                    self.buy()
                elif self.data.Close[-1] < self.bbm[-1] and self.position:
                    self.position.close()

        return BollingerBreakout

    if strat_key in ("supertrend_flip", "supertrend"):
        length = int(params.get("length", 10))
        multiplier = float(params.get("multiplier", 3.0))

        class SupertrendFlip(Strategy):
            def init(self):
                def _st_dir(h_arr, l_arr, c_arr):
                    st = ta.supertrend(pd.Series(h_arr), pd.Series(l_arr), pd.Series(c_arr), length=length, multiplier=multiplier)
                    return st.iloc[:, 1].to_numpy() if st is not None else np.full(len(c_arr), np.nan)

                self.st_dir = self.I(_st_dir, self.data.High, self.data.Low, self.data.Close)

            def next(self):
                if len(self.st_dir) < 2 or np.isnan(self.st_dir[-1]):
                    return
                if self.st_dir[-1] == 1 and not self.position:
                    self.buy()
                elif self.st_dir[-1] == -1 and self.position:
                    self.position.close()

        return SupertrendFlip

    raise HTTPException(status_code=400, detail=f"Unknown strategy '{strat_key}'")


@app.post("/api/strategy/run")
def run_strategy_backtest(req: StrategyRequest):
    df = _fetch_ohlcv(req.symbol, req.tf, req.range_key)[["Open", "High", "Low", "Close", "Volume"]].dropna()
    if len(df) < 10:
        raise HTTPException(status_code=400, detail="Not enough historical bars to run backtest.")

    strat_key = req.strategy.strip().lower().replace(" ", "_").replace("-", "_")
    strat_cls = _build_strategy_class(strat_key, req.params)

    try:
        bt = Backtest(
            df,
            strat_cls,
            cash=max(1000.0, float(req.capital)),
            commission=max(0.0, float(req.commission)),
            finalize_trades=True,
        )
        stats = bt.run()
        trades_df = stats["_trades"]
        trades = [
            {
                "entry_time": int(pd.to_datetime(row["EntryTime"]).timestamp() * 1000),
                "entry_price": round(float(row["EntryPrice"]), 2),
                "exit_time": int(pd.to_datetime(row["ExitTime"]).timestamp() * 1000),
                "exit_price": round(float(row["ExitPrice"]), 2),
                "pnl": round(float(row["PnL"]), 2),
                "size": int(row["Size"]),
            }
            for _, row in trades_df.iterrows()
        ]
        return {
            "symbol": req.symbol,
            "strategy": req.strategy,
            "return_pct": _safe_num(stats["Return [%]"]),
            "buy_hold_pct": _safe_num(stats["Buy & Hold Return [%]"]),
            "win_rate": _safe_num(stats["Win Rate [%]"]),
            "num_trades": int(stats["# Trades"]),
            "max_drawdown_pct": _safe_num(stats["Max. Drawdown [%]"]),
            "sharpe_ratio": _safe_num(stats["Sharpe Ratio"]),
            "final_equity": _safe_num(stats["Equity Final [$]"]),
            "trades": trades,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------------
# 7. PRICE & INDICATOR ALERTS (SQLite)
# ---------------------------------------------------------
class AlertPayload(BaseModel):
    symbol: str
    condition: str
    target_value: float


def _ist_now_str() -> str:
    return datetime.now(timezone(timedelta(hours=5, minutes=30))).strftime("%Y-%m-%d %H:%M:%S IST")


def _fetch_latest_prices(symbols: list[str]) -> dict[str, float]:
    """Batch-fetch latest close prices for a list of symbols."""
    prices: dict[str, float] = {}
    unique_syms = [s for s in dict.fromkeys(symbols) if s]
    if not unique_syms:
        return prices
    try:
        data = yf.download(unique_syms, period="5d", interval="1d", group_by="ticker", progress=False, auto_adjust=False)
        if len(unique_syms) == 1:
            sym = unique_syms[0]
            if not data.empty:
                close_col = data["Close"]
                if isinstance(close_col, pd.DataFrame):
                    close_col = close_col.iloc[:, 0]
                close_col = close_col.dropna()
                if not close_col.empty:
                    prices[sym] = round(float(close_col.iloc[-1]), 2)
        else:
            for sym in unique_syms:
                if sym in data and not data[sym].empty:
                    s = data[sym]["Close"].dropna()
                    if not s.empty:
                        prices[sym] = round(float(s.iloc[-1]), 2)
    except Exception:
        pass
    return prices


def _list_alerts_rows(conn: sqlite3.Connection) -> list[dict]:
    conn.row_factory = sqlite3.Row
    rows = conn.execute(
        "SELECT id, symbol, condition, target_value, active, triggered_at FROM alerts ORDER BY active DESC, rowid DESC"
    ).fetchall()
    return [dict(r) for r in rows]


@app.get("/api/alerts")
def get_alerts():
    with sqlite3.connect(DB_PATH) as conn:
        return _list_alerts_rows(conn)


@app.post("/api/alerts")
def create_alert(payload: AlertPayload):
    alert_id = uuid.uuid4().hex[:10]
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "INSERT INTO alerts (id, symbol, condition, target_value, active, triggered_at) VALUES (?, ?, ?, ?, 1, NULL)",
            (alert_id, payload.symbol.strip(), payload.condition.strip(), float(payload.target_value)),
        )
    return {"status": "created", "id": alert_id}


@app.delete("/api/alerts/{alert_id}")
def delete_alert(alert_id: str):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("DELETE FROM alerts WHERE id = ?", (alert_id,))
    return {"status": "deleted", "id": alert_id}


@app.post("/api/alerts/check")
def check_alerts():
    """Evaluate all active alerts against latest price & RSI(14)."""
    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        active_rows = conn.execute(
            "SELECT id, symbol, condition, target_value FROM alerts WHERE active = 1"
        ).fetchall()

        if not active_rows:
            return {"triggered": [], "alerts": _list_alerts_rows(conn)}

        metrics: dict[str, dict[str, float]] = {}
        for sym in {r["symbol"] for r in active_rows}:
            try:
                hist = yf.Ticker(sym).history(period="1mo", interval="1d", auto_adjust=False)
                if hist.empty:
                    continue
                close = hist["Close"].dropna()
                if close.empty:
                    continue
                rsi_series = ta.rsi(close, length=14)
                rsi_val = float(rsi_series.dropna().iloc[-1]) if rsi_series is not None and not rsi_series.dropna().empty else None
                metrics[sym] = {"price": float(close.iloc[-1]), "rsi": rsi_val}
            except Exception:
                continue

        triggered = []
        now_str = _ist_now_str()
        for r in active_rows:
            m = metrics.get(r["symbol"])
            if not m:
                continue
            cond = r["condition"]
            target = float(r["target_value"])
            price = m["price"]
            rsi_val = m["rsi"]

            hit = False
            actual = None
            if cond == "price_above" and price >= target:
                hit, actual = True, round(price, 2)
            elif cond == "price_below" and price <= target:
                hit, actual = True, round(price, 2)
            elif cond == "rsi_above" and rsi_val is not None and rsi_val >= target:
                hit, actual = True, round(rsi_val, 2)
            elif cond == "rsi_below" and rsi_val is not None and rsi_val <= target:
                hit, actual = True, round(rsi_val, 2)

            if hit:
                conn.execute(
                    "UPDATE alerts SET active = 0, triggered_at = ? WHERE id = ?",
                    (now_str, r["id"]),
                )
                triggered.append({
                    "id": r["id"],
                    "symbol": r["symbol"],
                    "condition": cond,
                    "target_value": target,
                    "actual_value": actual,
                    "triggered_at": now_str,
                })

        return {"triggered": triggered, "alerts": _list_alerts_rows(conn)}


# ---------------------------------------------------------
# 8. PAPER TRADING & JOURNAL (SQLite)
# ---------------------------------------------------------
class PaperOrderPayload(BaseModel):
    symbol: str
    side: str
    qty: int
    price: float | None = None


def _build_paper_snapshot(conn: sqlite3.Connection, live_override: dict[str, float] | None = None) -> dict:
    conn.row_factory = sqlite3.Row
    acct = conn.execute("SELECT cash, starting_balance FROM paper_account WHERE id = 1").fetchone()
    cash = float(acct["cash"]) if acct else 1000000.0
    starting_balance = float(acct["starting_balance"]) if acct else 1000000.0

    pos_rows = conn.execute("SELECT symbol, qty, avg_price FROM paper_positions ORDER BY symbol ASC").fetchall()
    price_map = _fetch_latest_prices([r["symbol"] for r in pos_rows])
    if live_override:
        price_map.update(live_override)

    positions = []
    total_unrealized = 0.0
    holdings_value = 0.0
    for r in pos_rows:
        sym = r["symbol"]
        qty = int(r["qty"])
        avg_price = float(r["avg_price"])
        ltp = float(price_map.get(sym, avg_price))
        unrealized = (ltp - avg_price) * qty
        unrealized_pct = ((ltp - avg_price) / avg_price * 100.0) if avg_price else 0.0
        total_unrealized += unrealized
        holdings_value += ltp * qty
        positions.append({
            "symbol": sym,
            "qty": qty,
            "avg_price": round(avg_price, 2),
            "ltp": round(ltp, 2),
            "unrealized_pnl": round(unrealized, 2),
            "unrealized_pct": round(unrealized_pct, 2),
        })

    trade_rows = conn.execute(
        "SELECT id, symbol, side, qty, price, pnl, executed_at FROM paper_trades ORDER BY id DESC LIMIT 50"
    ).fetchall()
    trades = [dict(t) for t in trade_rows]

    return {
        "cash": round(cash, 2),
        "starting_balance": round(starting_balance, 2),
        "equity": round(cash + holdings_value, 2),
        "total_unrealized_pnl": round(total_unrealized, 2),
        "positions": positions,
        "trades": trades,
    }


@app.get("/api/paper")
def get_paper_portfolio():
    with sqlite3.connect(DB_PATH) as conn:
        return _build_paper_snapshot(conn)


@app.post("/api/paper/order")
def place_paper_order(order: PaperOrderPayload):
    side = order.side.strip().upper()
    if side not in ("BUY", "SELL"):
        raise HTTPException(status_code=400, detail="Order side must be BUY or SELL.")
    if order.qty <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than zero.")

    sym = order.symbol.strip()
    exec_price = float(order.price) if order.price and order.price > 0 else _fetch_latest_prices([sym]).get(sym)
    if not exec_price or exec_price <= 0:
        raise HTTPException(status_code=400, detail=f"Could not resolve live price for {sym}.")

    exec_price = round(exec_price, 2)
    notional = exec_price * order.qty
    now_str = _ist_now_str()

    with sqlite3.connect(DB_PATH) as conn:
        conn.row_factory = sqlite3.Row
        acct = conn.execute("SELECT cash FROM paper_account WHERE id = 1").fetchone()
        cash = float(acct["cash"]) if acct else 1000000.0
        pos = conn.execute("SELECT qty, avg_price FROM paper_positions WHERE symbol = ?", (sym,)).fetchone()

        if side == "BUY":
            if cash < notional:
                raise HTTPException(status_code=400, detail=f"Insufficient virtual cash (need ₹{notional:,.2f}, have ₹{cash:,.2f}).")
            new_cash = cash - notional
            if pos:
                old_qty = int(pos["qty"])
                old_avg = float(pos["avg_price"])
                new_qty = old_qty + order.qty
                new_avg = ((old_qty * old_avg) + notional) / new_qty
                conn.execute(
                    "UPDATE paper_positions SET qty = ?, avg_price = ?, updated_at = ? WHERE symbol = ?",
                    (new_qty, new_avg, now_str, sym),
                )
            else:
                conn.execute(
                    "INSERT INTO paper_positions (symbol, qty, avg_price, updated_at) VALUES (?, ?, ?, ?)",
                    (sym, order.qty, exec_price, now_str),
                )
            conn.execute("UPDATE paper_account SET cash = ? WHERE id = 1", (new_cash,))
            conn.execute(
                "INSERT INTO paper_trades (symbol, side, qty, price, pnl, executed_at) VALUES (?, 'BUY', ?, ?, NULL, ?)",
                (sym, order.qty, exec_price, now_str),
            )
        else:
            if not pos or int(pos["qty"]) < order.qty:
                held = int(pos["qty"]) if pos else 0
                raise HTTPException(status_code=400, detail=f"Insufficient holdings in {sym} to sell (held: {held}, requested: {order.qty}).")
            old_qty = int(pos["qty"])
            avg_price = float(pos["avg_price"])
            realized_pnl = round((exec_price - avg_price) * order.qty, 2)
            new_cash = cash + notional
            rem_qty = old_qty - order.qty
            if rem_qty == 0:
                conn.execute("DELETE FROM paper_positions WHERE symbol = ?", (sym,))
            else:
                conn.execute(
                    "UPDATE paper_positions SET qty = ?, updated_at = ? WHERE symbol = ?",
                    (rem_qty, now_str, sym),
                )
            conn.execute("UPDATE paper_account SET cash = ? WHERE id = 1", (new_cash,))
            conn.execute(
                "INSERT INTO paper_trades (symbol, side, qty, price, pnl, executed_at) VALUES (?, 'SELL', ?, ?, ?, ?)",
                (sym, order.qty, exec_price, realized_pnl, now_str),
            )

        return _build_paper_snapshot(conn, live_override={sym: exec_price})


@app.post("/api/paper/reset")
def reset_paper_portfolio():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("UPDATE paper_account SET cash = starting_balance WHERE id = 1")
        conn.execute("DELETE FROM paper_positions")
        conn.execute("DELETE FROM paper_trades")
        return _build_paper_snapshot(conn)


# ---------------------------------------------------------
# 9. NSE STOCK SCREENER
# ---------------------------------------------------------
NIFTY_SCREENER_UNIVERSE = [
    "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ICICIBANK.NS",
    "SBIN.NS", "ITC.NS", "LT.NS", "BHARTIARTL.NS", "AXISBANK.NS",
    "KOTAKBANK.NS", "HINDUNILVR.NS", "BAJFINANCE.NS", "MARUTI.NS", "SUNPHARMA.NS",
    "TITAN.NS", "TATASTEEL.NS", "ASIANPAINT.NS", "WIPRO.NS", "ULTRACEMCO.NS",
    "NTPC.NS", "POWERGRID.NS", "M&M.NS", "ADANIENT.NS", "HCLTECH.NS",
]


@app.get("/api/screener")
def run_stock_screener(filter: str = "all"):
    """Scan curated Nifty 50 + Watchlist stocks using yfinance and pandas-ta."""
    with sqlite3.connect(DB_PATH) as conn:
        wl_syms = [r[0] for r in conn.execute("SELECT symbol FROM watchlist").fetchall() if not r[0].startswith("^")]

    universe = list(dict.fromkeys(NIFTY_SCREENER_UNIVERSE + wl_syms))
    filter_key = filter.strip().lower()

    try:
        data = yf.download(universe, period="6mo", interval="1d", group_by="ticker", progress=False, auto_adjust=False)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    results = []
    for sym in universe:
        try:
            sub = data[sym] if len(universe) > 1 else data
            if sub is None or sub.empty:
                continue
            sub = sub.dropna(subset=["Close", "Volume"])
            if len(sub) < 25:
                continue

            close = sub["Close"]
            vol = sub["Volume"]
            last_close = float(close.iloc[-1])
            prev_close = float(close.iloc[-2])
            chg_pct = ((last_close - prev_close) / prev_close * 100.0) if prev_close else 0.0

            rsi_s = ta.rsi(close, length=14)
            rsi_val = float(rsi_s.iloc[-1]) if rsi_s is not None and pd.notna(rsi_s.iloc[-1]) else None

            ema50_s = ta.ema(close, length=50)
            ema50_val = float(ema50_s.iloc[-1]) if ema50_s is not None and pd.notna(ema50_s.iloc[-1]) else None

            avg_vol20 = float(vol.iloc[-21:-1].mean()) if len(vol) >= 21 else float(vol.mean())
            vol_ratio = (float(vol.iloc[-1]) / avg_vol20) if avg_vol20 > 0 else 1.0

            macd_df = ta.macd(close)
            macd_bull = False
            if macd_df is not None and len(macd_df) >= 2:
                m_line = macd_df.iloc[-1, 0]
                s_line = macd_df.iloc[-1, 2]
                macd_bull = bool(pd.notna(m_line) and pd.notna(s_line) and m_line > s_line)

            if filter_key == "rsi_oversold" and not (rsi_val is not None and rsi_val < 30.0):
                continue
            if filter_key == "above_ema50" and not (ema50_val is not None and last_close > ema50_val):
                continue
            if filter_key == "volume_spike" and not (vol_ratio >= 1.5):
                continue
            if filter_key == "macd_bull" and not macd_bull:
                continue

            results.append({
                "symbol": sym,
                "short": sym.replace(".NS", "").replace(".BO", ""),
                "price": round(last_close, 2),
                "chg_pct": round(chg_pct, 2),
                "rsi": round(rsi_val, 2) if rsi_val is not None else None,
                "ema50": round(ema50_val, 2) if ema50_val is not None else None,
                "vol_ratio": round(vol_ratio, 2),
                "macd_bull": macd_bull,
            })
        except Exception:
            continue

    results.sort(key=lambda x: x["chg_pct"], reverse=True)
    return {"filter": filter_key, "scanned": len(universe), "count": len(results), "results": results}
