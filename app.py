import time
import io
import requests
import pandas as pd
import pandas_ta as ta
import yfinance as yf
import streamlit as st

try:
    from lightweight_charts_v5 import lightweight_charts_v5_component
except ImportError:
    from streamlit_lightweight_charts_v5 import lightweight_charts_v5_component

st.set_page_config(page_title="NSE Pro Charting Terminal", layout="wide")

# ---------------------------------------------------------
# 1. FETCH ALL NSE STOCK SYMBOLS (OFFICIAL NSE MASTER LIST)
# ---------------------------------------------------------
@st.cache_data(ttl=86400)
def get_all_nse_stocks() -> dict:
    """Downloads the complete list of active NSE listed equities."""
    url = "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv"
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    try:
        resp = requests.get(url, headers=headers, timeout=10)
        resp.raise_for_status()
        df = pd.read_csv(io.StringIO(resp.text))
        df.columns = df.columns.str.strip()
        return {
            f"{row['SYMBOL']} - {row['NAME OF COMPANY']}": row["SYMBOL"]
            for _, row in df.iterrows()
        }
    except Exception:
        # Fallback list if NSE blocks direct CSV fetch
        fallback = ["RELIANCE", "TCS", "HDFCBANK", "INFY", "ICICIBANK", "SBIN", "BHARTIARTL", "ITC", "LT", "TATAMOTORS"]
        return {f"{sym} - NSE Equity": sym for sym in fallback}

# ---------------------------------------------------------
# 2. FETCH HISTORICAL & LIVE INTRADAY DATA
# ---------------------------------------------------------
def fetch_stock_data(symbol: str, period: str, interval: str) -> pd.DataFrame:
    ticker = f"{symbol}.NS"
    df = yf.download(ticker, period=period, interval=interval, progress=False, auto_adjust=False)
    if df.empty:
        return pd.DataFrame()
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    df = df.reset_index()
    date_col = "Datetime" if "Datetime" in df.columns else "Date"
    df = df.rename(columns={date_col: "time", "Open": "open", "High": "high", "Low": "low", "Close": "close", "Volume": "volume"})
    df = df.dropna(subset=["open", "high", "low", "close"])
    return df

# ---------------------------------------------------------
# 3. CANDLE TYPE & INDICATOR TRANSFORMATIONS
# ---------------------------------------------------------
def compute_heikin_ashi(df: pd.DataFrame) -> pd.DataFrame:
    ha = df.copy()
    ha["close"] = (df["open"] + df["high"] + df["low"] + df["close"]) / 4
    ha_open = [(df["open"].iloc[0] + df["close"].iloc[0]) / 2]
    for i in range(1, len(df)):
        ha_open.append((ha_open[i - 1] + ha["close"].iloc[i - 1]) / 2)
    ha["open"] = ha_open
    ha["high"] = ha[["high", "open", "close"]].max(axis=1)
    ha["low"] = ha[["low", "open", "close"]].min(axis=1)
    return ha

def format_time_column(df: pd.DataFrame, is_intraday: bool) -> pd.Series:
    dt_series = pd.to_datetime(df["time"])
    if is_intraday:
        # Lightweight charts requires UNIX timestamp (int in seconds) for intraday intervals
        return dt_series.map(lambda x: int(x.timestamp()))
    return dt_series.dt.strftime("%Y-%m-%d")

# ---------------------------------------------------------
# 4. SIDEBAR CONTROLS
# ---------------------------------------------------------
st.sidebar.title("📈 NSE Terminal Controls")

stock_map = get_all_nse_stocks()
selected_label = st.sidebar.selectbox("Search Any NSE Stock", options=list(stock_map.keys()), index=0)
symbol = stock_map[selected_label]

candle_type = st.sidebar.selectbox(
    "Chart / Candle Type",
    ["Candlestick", "Heikin-Ashi", "Hollow Candles", "OHLC Bars", "Line", "Area"]
)

timeframe_map = {
    "1 Day (1m Live)": ("1d", "1m", True),
    "5 Days (5m Intraday)": ("5d", "5m", True),
    "1 Month (15m)": ("1mo", "15m", True),
    "6 Months (1D)": ("6mo", "1d", False),
    "1 Year (1D)": ("1y", "1d", False),
    "5 Years (1W)": ("5y", "1wk", False),
    "Max History (1M)": ("max", "1mo", False),
}
tf_label = st.sidebar.selectbox("History & Interval", list(timeframe_map.keys()), index=4)
period, interval, is_intraday = timeframe_map[tf_label]

st.sidebar.subheader("Technical Indicators")
show_ema20 = st.sidebar.checkbox("EMA 20", value=True)
show_ema50 = st.sidebar.checkbox("EMA 50", value=True)
show_bb = st.sidebar.checkbox("Bollinger Bands (20, 2)", value=False)
show_rsi = st.sidebar.checkbox("RSI (14) Sub-Pane", value=True)

live_refresh = st.sidebar.toggle("Live Auto-Refresh (every 15s)", value=False)

# ---------------------------------------------------------
# 5. MAIN DASHBOARD & CHART RENDERING
# ---------------------------------------------------------
df = fetch_stock_data(symbol, period, interval)

if df.empty:
    st.error(f"No data returned for {symbol}.NS. Market may be closed or ticker delisted.")
    st.stop()

# Live Price Header Metrics
latest = df.iloc[-1]
prev = df.iloc[-2] if len(df) > 1 else latest
price_diff = latest["close"] - prev["close"]
pct_diff = (price_diff / prev["close"]) * 100

col1, col2, col3, col4 = st.columns(4)
col1.metric(f"{symbol} (NSE)", f"₹{latest['close']:,.2f}", f"{price_diff:+.2f} ({pct_diff:+.2f}%)")
col2.metric("Day High", f"₹{latest['high']:,.2f}")
col3.metric("Day Low", f"₹{latest['low']:,.2f}")
col4.metric("Volume", f"{int(latest['volume']):,}")

# Prepare Data for Charting
chart_df = compute_heikin_ashi(df) if candle_type == "Heikin-Ashi" else df.copy()
chart_df["t"] = format_time_column(chart_df, is_intraday)

# Build Main Series based on selected Candle Type
ohlc_records = [
    {"time": row.t, "open": round(float(row.open), 2), "high": round(float(row.high), 2), "low": round(float(row.low), 2), "close": round(float(row.close), 2)}
    for row in chart_df.itertuples()
]

if candle_type in ["Candlestick", "Heikin-Ashi"]:
    main_series = {
        "type": "Candlestick",
        "data": ohlc_records,
        "options": {"upColor": "#26a69a", "downColor": "#ef5350", "borderVisible": False, "wickUpColor": "#26a69a", "wickDownColor": "#ef5350"}
    }
elif candle_type == "Hollow Candles":
    main_series = {
        "type": "Candlestick",
        "data": ohlc_records,
        "options": {"upColor": "transparent", "downColor": "#ef5350", "borderUpColor": "#26a69a", "borderDownColor": "#ef5350", "wickUpColor": "#26a69a", "wickDownColor": "#ef5350"}
    }
elif candle_type == "OHLC Bars":
    main_series = {
        "type": "Bar",
        "data": ohlc_records,
        "options": {"upColor": "#26a69a", "downColor": "#ef5350"}
    }
elif candle_type == "Line":
    main_series = {
        "type": "Line",
        "data": [{"time": r["time"], "value": r["close"]} for r in ohlc_records],
        "options": {"color": "#2962FF", "lineWidth": 2}
    }
else:  # Area
    main_series = {
        "type": "Area",
        "data": [{"time": r["time"], "value": r["close"]} for r in ohlc_records],
        "options": {"lineColor": "#2962FF", "topColor": "rgba(41, 98, 255, 0.4)", "bottomColor": "rgba(41, 98, 255, 0.0)"}
    }

series_list = [main_series]

# Overlay Indicators
if show_ema20:
    ema20 = ta.ema(df["close"], length=20)
    if ema20 is not None:
        ema20_data = [{"time": t, "value": round(float(v), 2)} for t, v in zip(chart_df["t"], ema20) if pd.notna(v)]
        if ema20_data:
            series_list.append({"type": "Line", "data": ema20_data, "options": {"color": "#ff9800", "lineWidth": 1, "title": "EMA 20"}})

if show_ema50:
    ema50 = ta.ema(df["close"], length=50)
    if ema50 is not None:
        ema50_data = [{"time": t, "value": round(float(v), 2)} for t, v in zip(chart_df["t"], ema50) if pd.notna(v)]
        if ema50_data:
            series_list.append({"type": "Line", "data": ema50_data, "options": {"color": "#ab47bc", "lineWidth": 1, "title": "EMA 50"}})

if show_bb:
    bb = ta.bbands(df["close"], length=20, std=2)
    if bb is not None and not bb.empty:
        upper = [{"time": t, "value": round(float(v), 2)} for t, v in zip(chart_df["t"], bb.iloc[:, 2]) if pd.notna(v)]
        lower = [{"time": t, "value": round(float(v), 2)} for t, v in zip(chart_df["t"], bb.iloc[:, 0]) if pd.notna(v)]
        if upper:
            series_list.append({"type": "Line", "data": upper, "options": {"color": "rgba(33, 150, 243, 0.6)", "lineWidth": 1, "title": "BB Upper"}})
        if lower:
            series_list.append({"type": "Line", "data": lower, "options": {"color": "rgba(33, 150, 243, 0.6)", "lineWidth": 1, "title": "BB Lower"}})

charts_config = [
    {
        "chart": {
            "layout": {"background": {"type": "solid", "color": "#131722"}, "textColor": "#d1d4dc"},
            "grid": {"vertLines": {"color": "#1e222d"}, "horzLines": {"color": "#1e222d"}},
            "timeScale": {"timeVisible": is_intraday, "secondsVisible": False},
            "crosshair": {"mode": 0},
        },
        "series": series_list,
        "height": 500,
    }
]

# Optional RSI Sub-Pane
if show_rsi:
    rsi = ta.rsi(df["close"], length=14)
    if rsi is not None:
        rsi_data = [{"time": t, "value": round(float(v), 2)} for t, v in zip(chart_df["t"], rsi) if pd.notna(v)]
        if rsi_data:
            charts_config.append({
                "chart": {
                    "layout": {"background": {"type": "solid", "color": "#131722"}, "textColor": "#d1d4dc"},
                    "grid": {"vertLines": {"color": "#1e222d"}, "horzLines": {"color": "#1e222d"}},
                    "timeScale": {"timeVisible": is_intraday},
                },
                "series": [{"type": "Line", "data": rsi_data, "options": {"color": "#26c6da", "lineWidth": 2, "title": "RSI 14"}}],
                "height": 160,
            })

lightweight_charts_v5_component(name=f"chart_{symbol}_{candle_type}_{tf_label}", charts=charts_config, height=680 if show_rsi else 510)

# Live Auto-Refresh Loop
if live_refresh:
    time.sleep(15)
    st.rerun()
