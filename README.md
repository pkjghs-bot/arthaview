# NSE Pro Charting Terminal

A local, high-performance browser-based technical charting dashboard for all NSE (National Stock Exchange of India) equities.

## Stack & Architecture
- **Streamlit**: Web frontend & UI controls.
- **TradingView Lightweight Charts (`lightweight_charts_v5`)**: High-performance interactive HTML5 canvas financial charts.
- **yfinance**: Market data engine fetching historical and live intraday OHLCV for NSE tickers (`.NS`).
- **pandas-ta & pandas**: Heikin-Ashi candle generation and technical indicators (EMA, Bollinger Bands, RSI).
- **NSE Equity Master (Official CSV)**: Real-time dynamic fetch of 2,000+ listed NSE equities.

---

## Features
1. **2,000+ NSE Stocks**: Search and select any NSE stock by ticker or company name.
2. **6 Candle / Chart Types**:
   - Candlestick (Standard)
   - Heikin-Ashi (Real-time computed)
   - Hollow Candles
   - OHLC Bars
   - Line
   - Area
3. **Flexible Timeframes**:
   - 1 Day (1m Live)
   - 5 Days (5m Intraday)
   - 1 Month (15m)
   - 6 Months (1D)
   - 1 Year (1D)
   - 5 Years (1W)
   - Max History (1M)
4. **Technical Indicators**:
   - EMA 20 (Exponential Moving Average)
   - EMA 50
   - Bollinger Bands (20, 2)
   - RSI (14) with dedicated sub-pane
5. **Live Polling**:
   - Toggle "Live Auto-Refresh" to refresh data every 15 seconds.

---

## How to Run

### Option 1: Quick Launch
Double-click `run.bat` in this folder.

### Option 2: Command Line
Open terminal in this directory:
```bash
.venv\Scripts\activate
streamlit run app.py
```
Open your browser at `http://localhost:8501` (or `http://localhost:8502`).
