let chart = null;
let currentSymbol = "^NSEI";
let currentTf = "1D";
let currentRange = "1Y";
let rawBars = [];
let currentCandleMode = "candle_solid";
let currentLivePrice = null;

const chartSlots = [
  { idx: 0, chart: null, symbol: "^NSEI", tf: "1D", range: "1Y", candleMode: "candle_solid", rawBars: [], summary: null },
  { idx: 1, chart: null, symbol: "RELIANCE.NS", tf: "1D", range: "1Y", candleMode: "candle_solid", rawBars: [], summary: null },
  { idx: 2, chart: null, symbol: "TCS.NS", tf: "1D", range: "1Y", candleMode: "candle_solid", rawBars: [], summary: null },
  { idx: 3, chart: null, symbol: "HDFCBANK.NS", tf: "1D", range: "1Y", candleMode: "candle_solid", rawBars: [], summary: null },
];
let activeSlotIdx = 0;
let chartLayout = "1x1";

let activeIndSide = "technicals";
let activeIndTab = "Indicators";
let favIndicators = JSON.parse(localStorage.getItem("arthaview_fav_inds") || "[]");

// Full catalog matching your TradingView screenshots
// engine: KLineChart built-in/custom name (null = queued as "Soon" for future updates)
const INDICATORS = [
  // --- LIVE BUILT-IN & CUSTOM INDICATORS ---
  { id: "MA", name: "Moving average (MA)", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "MA" },
  { id: "SMA", name: "Simple moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "SMA" },
  { id: "EMA", name: "Exponential moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "EMA" },
  { id: "BOLL", name: "Bollinger Bands", cat: "Volatility", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "BOLL" },
  { id: "SAR", name: "Parabolic SAR", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "SAR" },
  { id: "VWAP", name: "Volume-weighted average price (VWAP)", cat: "Volume", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "VWAP" },
  { id: "BBI", name: "Bull bear index (BBI)", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "BBI" },
  { id: "VOL", name: "Volume", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "VOL" },
  { id: "RSI", name: "Relative strength index (RSI)", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "RSI" },
  { id: "MACD", name: "Moving average convergence divergence (MACD)", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "MACD" },
  { id: "DMI", name: "Directional movement index (DMI)", cat: "Trend", tab: "Indicators", side: "technicals", pane: null, engine: "DMI" },
  { id: "AO", name: "Awesome oscillator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "AO" },
  { id: "CCI", name: "Commodity channel index (CCI)", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "CCI" },
  { id: "KDJ", name: "Stochastic (KDJ)", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "KDJ" },
  { id: "WR", name: "Williams %R", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "WR" },
  { id: "OBV", name: "On-balance volume (OBV)", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "OBV" },
  { id: "ROC", name: "Rate of change (ROC)", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "ROC" },
  { id: "TRIX", name: "TRIX", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "TRIX" },
  { id: "MTM", name: "Momentum", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "MTM" },
  { id: "EMV", name: "Ease of movement", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "EMV" },
  { id: "VR", name: "Volume ratio", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "VR" },
  { id: "DMA", name: "DMA (Different of Moving Average)", cat: "Trend", tab: "Indicators", side: "technicals", pane: null, engine: "DMA" },
  { id: "BIAS", name: "BIAS", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "BIAS" },
  { id: "AVP", name: "Average price (AVP)", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "AVP" },

  // --- ALL REMAINING INDICATORS FROM YOUR SCREENSHOTS (Queued for upcoming updates) ---
  { id: "VOL24", name: "24-hour volume", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:vol24" },
  { id: "AD", name: "Accumulation/distribution", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:ad" },
  { id: "ADL", name: "Advance-decline line", cat: "Breadth", tab: "Indicators", side: "technicals", pane: null, engine: "API:adl" },
  { id: "ADR_R", name: "Advance-decline ratio", cat: "Breadth", tab: "Indicators", side: "technicals", pane: null, engine: "API:adr_r" },
  { id: "ADR_B", name: "Advance-decline ratio (bars)", cat: "Breadth", tab: "Indicators", side: "technicals", pane: null, engine: "API:adr_b" },
  { id: "ALMA", name: "Arnaud Legoux moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:alma" },
  { id: "AROON", name: "Aroon", cat: "Trend", tab: "Indicators", side: "technicals", pane: null, engine: "API:aroon" },
  { id: "AROON_OSC", name: "Aroon oscillator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:aroon_osc" },
  { id: "AUTO_FIB_EXT", name: "Auto fib extension", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: "API:auto_fib_ext" },
  { id: "AUTO_FIB_RET", name: "Auto fib retracement", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: "API:auto_fib_ret" },
  { id: "AUTO_KEY", name: "Auto key levels (BETA)", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: null },
  { id: "AUTO_PITCH", name: "Auto pitchfork", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: null },
  { id: "AUTO_TL", name: "Auto trendlines (BETA)", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: null },
  { id: "ADR", name: "Average daily range", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:adr" },
  { id: "ADX", name: "Average directional index", cat: "Trend", tab: "Indicators", side: "technicals", pane: null, engine: "API:adx" },
  { id: "ATR", name: "Average true range", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:atr" },
  { id: "BOP", name: "Balance of power", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:bop" },
  { id: "BBTREND", name: "BBTrend", cat: "Trend", tab: "Indicators", side: "technicals", pane: null, engine: "API:bbtrend" },
  { id: "BB_PCTB", name: "Bollinger Bands %b", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:bb_pctb" },
  { id: "BBW", name: "Bollinger BandWidth", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:bbw" },
  { id: "BBARS", name: "Bollinger Bars", cat: "Volatility", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:bbars" },
  { id: "BBP", name: "Bull bear power", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:bbp" },
  { id: "CMF", name: "Chaikin money flow", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:cmf" },
  { id: "CH_OSC", name: "Chaikin oscillator", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:ch_osc" },
  { id: "CKS", name: "Chande Kroll stop", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:cks" },
  { id: "CMO", name: "Chande momentum oscillator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:cmo" },
  { id: "CE", name: "Chandelier exit", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:ce" },
  { id: "CHOP_Z", name: "Chop zone", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:chop_z" },
  { id: "CHOP", name: "Choppiness index", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:chop" },
  { id: "CRSI", name: "Connors RSI", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:crsi" },
  { id: "COPP", name: "Coppock curve", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:copp" },
  { id: "CORR", name: "Correlation coefficient", cat: "Stats", tab: "Indicators", side: "technicals", pane: null, engine: "API:corr" },
  { id: "CVD", name: "Cumulative volume delta", cat: "Volume", tab: "Profiles", side: "technicals", pane: null, engine: null },
  { id: "CVI", name: "Cumulative volume index", cat: "Breadth", tab: "Indicators", side: "technicals", pane: null, engine: "API:cvi" },
  { id: "DPO", name: "Detrended price oscillator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:dpo" },
  { id: "DC", name: "Donchian channels", cat: "Volatility", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:dc" },
  { id: "DEMA", name: "Double exponential moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:dema" },
  { id: "EFI", name: "Elder's force index", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:efi" },
  { id: "ENV", name: "Envelope", cat: "Volatility", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:env" },
  { id: "FISH", name: "Fisher transform", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:fish" },
  { id: "GAPS", name: "Gaps", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: null },
  { id: "HV", name: "Historical volatility", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:hv" },
  { id: "HMA", name: "Hull moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:hma" },
  { id: "ICHI", name: "Ichimoku cloud", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:ichi" },
  { id: "KAMA", name: "Kaufman's adaptive moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:kama" },
  { id: "KC", name: "Keltner channels", cat: "Volatility", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:kc" },
  { id: "KVO", name: "Klinger oscillator", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:kvo" },
  { id: "KST", name: "Know sure thing", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:kst" },
  { id: "LSMA", name: "Least squares moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:lsma" },
  { id: "LRC", name: "Linear regression channel", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:lrc" },
  { id: "MASS", name: "Mass index", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:mass" },
  { id: "MCG", name: "McGinley dynamic", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:mcg" },
  { id: "MED", name: "Median", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:med" },
  { id: "MFI", name: "Money flow index", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:mfi" },
  { id: "MOON", name: "Moon phases", cat: "Cycles", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:moon" },
  { id: "MACROSS", name: "Moving average crossover", cat: "Strategies", tab: "Strategies", side: "technicals", pane: "candle_pane", engine: "STRATEGY:SMA Crossover" },
  { id: "STRAT_SMA", name: "SMA Crossover (20/50)", cat: "Strategy", tab: "Strategies", side: "technicals", pane: "candle_pane", engine: "STRATEGY:SMA Crossover" },
  { id: "STRAT_EMA", name: "EMA Crossover (12/26)", cat: "Strategy", tab: "Strategies", side: "technicals", pane: "candle_pane", engine: "STRATEGY:EMA Crossover" },
  { id: "STRAT_RSI", name: "RSI Mean Reversion (30/70)", cat: "Strategy", tab: "Strategies", side: "technicals", pane: "candle_pane", engine: "STRATEGY:RSI Mean Reversion" },
  { id: "STRAT_MACD", name: "MACD Signal Cross (12/26/9)", cat: "Strategy", tab: "Strategies", side: "technicals", pane: "candle_pane", engine: "STRATEGY:MACD Signal Cross" },
  { id: "STRAT_BB", name: "Bollinger Band Breakout", cat: "Strategy", tab: "Strategies", side: "technicals", pane: "candle_pane", engine: "STRATEGY:Bollinger Band Breakout" },
  { id: "STRAT_ST", name: "Supertrend Flip (10,3)", cat: "Strategy", tab: "Strategies", side: "technicals", pane: "candle_pane", engine: "STRATEGY:Supertrend Flip" },
  { id: "MARIB", name: "Moving average ribbon", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:marib" },
  { id: "MTPC", name: "Multi-time period charts", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:mtpc" },
  { id: "NVI", name: "Negative volume index", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:nvi" },
  { id: "NETV", name: "Net volume", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:netv" },
  { id: "OI", name: "Open interest", cat: "Options", tab: "Options", side: "technicals", pane: null, engine: null },
  { id: "PVO", name: "Percentage volume oscillator", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:pvo" },
  { id: "PERF", name: "Performance", cat: "Stats", tab: "Indicators", side: "technicals", pane: null, engine: "API:perf" },
  { id: "PPHL", name: "Pivot points high low", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: null },
  { id: "PPS", name: "Pivot points standard", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: "API:pps" },
  { id: "PVI", name: "Positive volume index", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:pvi" },
  { id: "PMO", name: "Price momentum oscillator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:pmo" },
  { id: "PO", name: "Price oscillator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:po" },
  { id: "PT", name: "Price target", cat: "Fundamentals", tab: "Indicators", side: "fundamentals", pane: "candle_pane", engine: null },
  { id: "PVT", name: "Price-volume trend", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:pvt" },
  { id: "PSK", name: "Pring's special K", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:psk" },
  { id: "RCI", name: "Rank correlation index", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:rci" },
  { id: "RCIRIB", name: "RCI ribbon", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:rcirib" },
  { id: "RVI", name: "Relative vigor index", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:rvi" },
  { id: "RVOLI", name: "Relative volatility index", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:rvoli" },
  { id: "RVOL", name: "Relative volume at time", cat: "Volume", tab: "Indicators", side: "technicals", pane: null, engine: "API:rvol" },
  { id: "RB_INTRA", name: "Rob Booker - intraday pivot points", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: null },
  { id: "RB_KNOX", name: "Rob Booker - Knoxville divergence", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:rb_knox" },
  { id: "RB_MISS", name: "Rob Booker - missed pivot points", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: null },
  { id: "RB_REV", name: "Rob Booker - reversal", cat: "Strategies", tab: "Strategies", side: "technicals", pane: "candle_pane", engine: null },
  { id: "RB_ZIV", name: "Rob Booker - Ziv ghost pivots", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: null },
  { id: "RSIDIV", name: "RSI divergence indicator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:rsidiv" },
  { id: "SEASON", name: "Seasonality", cat: "Fundamentals", tab: "Indicators", side: "fundamentals", pane: null, engine: null },
  { id: "SMI_IND", name: "SMI ergodic indicator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:smi_ind" },
  { id: "SMI_OSC", name: "SMI ergodic oscillator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:smi_osc" },
  { id: "SMMA", name: "Smoothed moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:smma" },
  { id: "STOCH_MI", name: "Stochastic momentum index", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:stoch_mi" },
  { id: "STOCH_RSI", name: "Stochastic RSI", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:stoch_rsi" },
  { id: "ST", name: "Supertrend", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:supertrend" },
  { id: "TECH_RAT", name: "Technical ratings", cat: "Stats", tab: "Indicators", side: "technicals", pane: null, engine: "API:tech_rat" },
  { id: "TWAP", name: "Time-weighted average price", cat: "Volume", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:twap" },
  { id: "SESSIONS", name: "Trading sessions", cat: "Profiles", tab: "Profiles", side: "technicals", pane: "candle_pane", engine: null },
  { id: "TSI_TR", name: "Trend strength index", cat: "Trend", tab: "Indicators", side: "technicals", pane: null, engine: "API:tsi_tr" },
  { id: "TEMA", name: "Triple exponential moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:tema" },
  { id: "TSI", name: "True strength index", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:tsi" },
  { id: "ULCER", name: "Ulcer index", cat: "Volatility", tab: "Indicators", side: "technicals", pane: null, engine: "API:ulcer" },
  { id: "UO", name: "Ultimate oscillator", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:uo" },
  { id: "UDVOL", name: "Up/down volume", cat: "Volume", tab: "Profiles", side: "technicals", pane: null, engine: null },
  { id: "VAP", name: "Visible average price", cat: "Profiles", tab: "Profiles", side: "technicals", pane: "candle_pane", engine: null },
  { id: "VSTOP", name: "Volatility stop", cat: "Volatility", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:vstop" },
  { id: "VDELTA", name: "Volume delta", cat: "Volume", tab: "Profiles", side: "technicals", pane: null, engine: "API:vdelta" },
  { id: "VWMA", name: "Volume-weighted moving average", cat: "Volume", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:vwma" },
  { id: "VORTEX", name: "Vortex indicator", cat: "Trend", tab: "Indicators", side: "technicals", pane: null, engine: "API:vortex" },
  { id: "VWAP_AUTO", name: "VWAP auto-anchored", cat: "Volume", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:vwap_auto" },
  { id: "WMA", name: "Weighted moving average", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:wma" },
  { id: "ALLIGATOR", name: "Williams alligator", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:alligator" },
  { id: "FRACTAL", name: "Williams fractal", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: "API:fractal" },
  { id: "WCCI", name: "Woodies CCI", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:wcci" },
  { id: "ZIGZAG", name: "Zigzag", cat: "Patterns", tab: "Patterns", side: "technicals", pane: "candle_pane", engine: "API:zigzag" },
];

// Register custom VWAP and backend multi-series pandas-ta indicators on KLineChart v9
const backendIndicatorData = {};
const activeBackendIndicators = new Map();

if (typeof klinecharts !== "undefined" && klinecharts.registerIndicator) {
  klinecharts.registerIndicator({
    name: "VWAP",
    shortName: "VWAP",
    series: "price",
    figures: [{ key: "vwap", title: "VWAP: ", type: "line" }],
    calc: (dataList) => {
      let cumPV = 0, cumV = 0;
      return dataList.map((k) => {
        const typical = (k.high + k.low + k.close) / 3;
        const vol = k.volume || 0;
        cumPV += typical * vol;
        cumV += vol;
        return { vwap: cumV > 0 ? Number((cumPV / cumV).toFixed(2)) : k.close };
      });
    },
  });
}

async function fetchApiIndicator(regName, indKey) {
  const query = currentRange
    ? `name=${encodeURIComponent(indKey)}&range_key=${encodeURIComponent(currentRange)}`
    : `name=${encodeURIComponent(indKey)}&tf=${encodeURIComponent(currentTf)}`;
  const res = await fetch(`/api/indicator/${encodeURIComponent(currentSymbol)}?${query}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    return { ok: false, detail: err.detail };
  }
  const data = await res.json();
  backendIndicatorData[regName] = {
    lines: data.lines,
    dataMap: new Map(data.rows.map((r) => [r.timestamp, r.values])),
  };
  return { ok: true, data };
}

function getChartThemeStyles(isDark) {
  return {
    grid: {
      horizontal: { color: isDark ? "#1e293b" : "#eef2f6" },
      vertical: { color: isDark ? "#1e293b" : "#eef2f6" },
    },
    xAxis: {
      axisLine: { color: isDark ? "#334155" : "#e5e7ef" },
      tickText: { color: isDark ? "#94a3b8" : "#64748b" },
    },
    yAxis: {
      axisLine: { color: isDark ? "#334155" : "#e5e7ef" },
      tickText: { color: isDark ? "#94a3b8" : "#64748b" },
    },
    crosshair: {
      horizontal: { line: { color: isDark ? "#475569" : "#94a3b8" } },
      vertical: { line: { color: isDark ? "#475569" : "#94a3b8" } },
    },
  };
}

function initSlotChart(slotIdx) {
  const slot = chartSlots[slotIdx];
  if (slot.chart) return slot.chart;
  const isDark = document.body.classList.contains("dark");
  const c = klinecharts.init(`chartCanvas${slotIdx}`, {
    styles: {
      ...getChartThemeStyles(isDark),
      candle: {
        type: "candle_solid",
        bar: {
          upColor: "#0d9488", downColor: "#e11d48",
          upBorderColor: "#0d9488", downBorderColor: "#e11d48",
          upWickColor: "#0d9488", downWickColor: "#e11d48",
        },
      },
    },
  });
  c.createIndicator("VOL");
  c.subscribeAction("onCrosshairChange", (data) => {
    if (slotIdx !== activeSlotIdx) return;
    if (data && data.kLineData) {
      updateOhlcLegend(data.kLineData);
    } else if (slot.rawBars.length) {
      updateOhlcLegend(slot.rawBars[slot.rawBars.length - 1]);
    }
  });
  slot.chart = c;
  return c;
}

function initChart() {
  initSlotChart(0);
  syncActiveSlotGlobals();
  lucide.createIcons();
}

function syncActiveSlotGlobals() {
  const slot = chartSlots[activeSlotIdx];
  chart = slot.chart;
  currentSymbol = slot.symbol;
  currentTf = slot.tf;
  currentRange = slot.range;
  currentCandleMode = slot.candleMode;
  rawBars = slot.rawBars;
  currentLivePrice = slot.summary ? slot.summary.price : null;

  document.getElementById("tfLabel").innerText = currentTf;
  document.querySelectorAll("#rangeBar button").forEach((b) => {
    b.classList.toggle("active", b.dataset.range === currentRange);
  });
  const alertLbl = document.getElementById("alertSymLabel");
  if (alertLbl) alertLbl.innerText = currentSymbol;

  if (slot.summary) {
    renderHeaderAndQuote(slot.symbol, slot.summary);
  }
  if (slot.rawBars.length) {
    const activeBars = slot.candleMode === "heikin_ashi" ? computeHeikinAshi(slot.rawBars) : slot.rawBars;
    updateOhlcLegend(activeBars[activeBars.length - 1]);
  }
}

function renderHeaderAndQuote(sym, s) {
  const cls = s.chg >= 0 ? "pos" : "neg";
  const sign = s.chg >= 0 ? "+" : "";
  document.getElementById("hdrSymbol").innerText = sym;
  document.getElementById("hdrPrice").innerText = s.price.toLocaleString("en-IN");
  document.getElementById("hdrChange").innerHTML = `<span class="${cls}">${sign}${s.chg} (${sign}${s.pct}%)</span>`;

  document.getElementById("quoteSymbol").innerText = sym;
  document.getElementById("quotePrice").innerText = s.price.toLocaleString("en-IN");
  document.getElementById("quoteChange").innerHTML = `<span class="${cls}">${sign}${s.chg} (${sign}${s.pct}%)</span>`;
  document.getElementById("quoteVolume").innerText = s.volume.toLocaleString("en-IN");
}

function setActiveSlot(idx) {
  if (activeSlotIdx === idx) return;
  activeSlotIdx = idx;
  document.querySelectorAll(".chart-pane").forEach((el, i) => el.classList.toggle("active-pane", i === idx));
  syncActiveSlotGlobals();
  loadDrawings();
}

function resizeVisibleCharts() {
  const count = chartLayout === "2x2" ? 4 : chartLayout === "2x1" ? 2 : 1;
  setTimeout(() => {
    for (let i = 0; i < count; i++) {
      if (chartSlots[i].chart) chartSlots[i].chart.resize();
    }
  }, 0);
}

async function setChartLayout(layout) {
  chartLayout = layout;
  const count = layout === "2x2" ? 4 : layout === "2x1" ? 2 : 1;
  const grid = document.getElementById("chartGrid");
  grid.classList.remove("layout-1x1", "layout-2x1", "layout-2x2");
  grid.classList.add(`layout-${layout}`);
  document.getElementById("layoutLabel").innerText = layout;
  document.getElementById("layoutMenu").classList.add("hidden");

  for (let i = 0; i < 4; i++) {
    const pane = document.getElementById(`chartPane${i}`);
    pane.classList.toggle("hidden", i >= count);
    if (i < count) {
      initSlotChart(i);
      if (!chartSlots[i].rawBars.length) loadSlotData(i);
    }
  }
  if (activeSlotIdx >= count) setActiveSlot(0);
  resizeVisibleCharts();
}

function updateOhlcLegend(bar) {
  const el = document.getElementById("ohlcLegend");
  if (!el || !bar) return;
  const diff = bar.close - bar.open;
  const pct = bar.open ? (diff / bar.open) * 100 : 0;
  const cls = diff >= 0 ? "pos" : "neg";
  const sign = diff >= 0 ? "+" : "";
  el.innerHTML =
    `O <span class="${cls}">${bar.open.toFixed(2)}</span> ` +
    `H <span class="${cls}">${bar.high.toFixed(2)}</span> ` +
    `L <span class="${cls}">${bar.low.toFixed(2)}</span> ` +
    `C <span class="${cls}">${bar.close.toFixed(2)}</span> ` +
    `<span class="${cls}">${sign}${diff.toFixed(2)} (${sign}${pct.toFixed(2)}%)</span>`;
}

function computeHeikinAshi(bars) {
  if (!bars.length) return [];
  const ha = [];
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const close = (b.open + b.high + b.low + b.close) / 4;
    const open = i === 0 ? (b.open + b.close) / 2 : (ha[i - 1].open + ha[i - 1].close) / 2;
    const high = Math.max(b.high, open, close);
    const low = Math.min(b.low, open, close);
    ha.push({
      timestamp: b.timestamp,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: b.volume,
    });
  }
  return ha;
}

function renderSlotSeries(slotIdx = activeSlotIdx) {
  const slot = chartSlots[slotIdx];
  if (!slot.rawBars.length || !slot.chart) return;
  const activeBars = slot.candleMode === "heikin_ashi" ? computeHeikinAshi(slot.rawBars) : slot.rawBars;
  slot.chart.setStyles({
    candle: { type: slot.candleMode === "heikin_ashi" ? "candle_solid" : slot.candleMode },
  });
  slot.chart.applyNewData(activeBars);
  if (slotIdx === activeSlotIdx) {
    rawBars = slot.rawBars;
    updateOhlcLegend(activeBars[activeBars.length - 1]);
  }
}

function renderActiveSeries() {
  renderSlotSeries(activeSlotIdx);
}

async function loadSlotData(slotIdx = activeSlotIdx) {
  const slot = chartSlots[slotIdx];
  const query = slot.range
    ? `range_key=${encodeURIComponent(slot.range)}`
    : `tf=${encodeURIComponent(slot.tf)}`;
  const res = await fetch(`/api/chart/${encodeURIComponent(slot.symbol)}?${query}`);
  if (!res.ok) return;
  const data = await res.json();
  slot.rawBars = data.bars;
  slot.summary = data.summary;

  const paneSym = document.getElementById(`paneSym${slotIdx}`);
  const panePx = document.getElementById(`panePx${slotIdx}`);
  if (paneSym) paneSym.innerText = slot.symbol;
  if (panePx) {
    const cls = data.summary.chg >= 0 ? "pos" : "neg";
    const sign = data.summary.chg >= 0 ? "+" : "";
    panePx.innerHTML = `<span class="${cls}">${data.summary.price.toLocaleString("en-IN")} (${sign}${data.summary.pct}%)</span>`;
  }

  if (slotIdx === activeSlotIdx) {
    syncActiveSlotGlobals();
    if (activeBackendIndicators.size > 0) {
      await Promise.all(
        [...activeBackendIndicators.entries()].map(([regName, apiName]) => fetchApiIndicator(regName, apiName))
      );
    }
  }

  renderSlotSeries(slotIdx);

  if (slotIdx === activeSlotIdx) {
    renderHeaderAndQuote(slot.symbol, data.summary);
    await loadDrawings();
  }
}

async function loadChartData() {
  return loadSlotData(activeSlotIdx);
}

function selectSymbol(symbol) {
  chartSlots[activeSlotIdx].symbol = symbol;
  currentSymbol = symbol;
  loadSlotData(activeSlotIdx);
}

function setIntervalTf(tf) {
  chartSlots[activeSlotIdx].tf = tf;
  chartSlots[activeSlotIdx].range = "";
  currentTf = tf;
  currentRange = "";
  document.getElementById("tfLabel").innerText = tf;
  document.getElementById("tfMenu").classList.add("hidden");
  document.querySelectorAll("#rangeBar button").forEach(b => b.classList.remove("active"));
  loadSlotData(activeSlotIdx);
}

function setCandleStyle(type) {
  chartSlots[activeSlotIdx].candleMode = type;
  currentCandleMode = type;
  renderSlotSeries(activeSlotIdx);
  document.getElementById("candleMenu").classList.add("hidden");
}

// Indicators Modal
function toggleFav(event, id) {
  event.stopPropagation();
  if (favIndicators.includes(id)) favIndicators = favIndicators.filter(x => x !== id);
  else favIndicators.push(id);
  localStorage.setItem("arthaview_fav_inds", JSON.stringify(favIndicators));
  renderIndicators(document.getElementById("indSearch").value);
}

function renderIndicators(filter = "") {
  const list = document.getElementById("indList");
  const f = filter.trim().toLowerCase();

  const filtered = INDICATORS.filter((i) => {
    const matchesSearch = !f || i.name.toLowerCase().includes(f) || i.id.toLowerCase().includes(f);
    if (!matchesSearch) return false;
    if (f) return true; // Searching scans the entire catalog
    if (activeIndSide === "favorites") return favIndicators.includes(i.id);
    if (activeIndSide === "technicals") return i.side === "technicals" && i.tab === activeIndTab;
    return i.side === activeIndSide;
  });

  if (!filtered.length) {
    list.innerHTML = `<div style="padding:24px;text-align:center;color:var(--muted);font-size:13px;">No items in this section yet — ready for upcoming updates.</div>`;
    return;
  }

  const unavailable = new Set([]);
  list.innerHTML = filtered.map((i) => {
    const starred = favIndicators.includes(i.id);
    const badge = unavailable.has(i.id)
      ? `<span class="badge-soon">Feed N/A</span>`
      : `<span class="badge-live">${i.cat}</span>`;
    return `
      <div class="ind-row" onclick="applyIndicator('${i.id}', ${i.pane ? `'${i.pane}'` : 'null'}, ${i.engine ? `'${i.engine}'` : 'null'})">
        <div class="ind-row-left">
          <span class="fav-star ${starred ? 'starred' : ''}" onclick="toggleFav(event, '${i.id}')">${starred ? '★' : '☆'}</span>
          <strong>${i.name}</strong>
        </div>
        ${badge}
      </div>`;
  }).join("");
}

async function applyIndicator(id, pane, engine) {
  // 0. Strategy Backtester entry
  if (engine && engine.startsWith("STRATEGY:")) {
    const stratName = engine.replace("STRATEGY:", "");
    document.getElementById("indModal").classList.add("hidden");
    const sel = document.getElementById("stratSelect");
    if (sel) sel.value = stratName;
    toggleStrategyDrawer(true);
    await runSelectedStrategy();
    return;
  }

  // 1. Native KLineChart built-in or custom JS indicator (MA, EMA, BOLL, RSI, MACD, VWAP, etc.)
  if (engine && !engine.startsWith("API:")) {
    if (pane) chart.createIndicator(engine, true, { id: pane });
    else chart.createIndicator(engine);
    document.getElementById("indModal").classList.add("hidden");
    return;
  }

  // 2. Otherwise fetch from local Python pandas-ta backend
  const indKey = engine ? engine.replace("API:", "") : id.toLowerCase();
  const regName = `PY_${id}`;
  const result = await fetchApiIndicator(regName, indKey);
  if (!result.ok) {
    alert(result.detail || `${id} is not implemented on the backend yet.`);
    return;
  }

  const { data } = result;
  const colors = ["#4f46e5", "#0d9488", "#e11d48", "#f59e0b", "#0ea5e9", "#8b5cf6"];
  const figures = data.lines.map((lineName, idx) => ({
    key: `line_${idx}`,
    title: `${lineName}: `,
    type: "line",
    styles: () => ({ color: colors[idx % colors.length] }),
  }));

  klinecharts.registerIndicator({
    name: regName,
    shortName: id,
    series: pane === "candle_pane" ? "price" : "normal",
    figures,
    calc: (dataList) => {
      const store = backendIndicatorData[regName];
      if (!store) return dataList.map(() => ({}));
      return dataList.map((k) => {
        const vals = store.dataMap.get(k.timestamp) || {};
        const point = {};
        store.lines.forEach((lineName, idx) => {
          point[`line_${idx}`] = vals[lineName] ?? null;
        });
        return point;
      });
    },
  });

  activeBackendIndicators.set(regName, indKey);
  if (pane) chart.createIndicator(regName, true, { id: pane });
  else chart.createIndicator(regName);
  document.getElementById("indModal").classList.add("hidden");
}

// Wire up modal sidebar & tab pills
document.querySelectorAll(".ms-item").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".ms-item").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeIndSide = btn.dataset.side;
    renderIndicators(document.getElementById("indSearch").value);
  };
});

document.querySelectorAll("#indTabs .mt-pill").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll("#indTabs .mt-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeIndTab = btn.dataset.tab;
    activeIndSide = "technicals";
    document.querySelectorAll(".ms-item").forEach((b) => b.classList.toggle("active", b.dataset.side === "technicals"));
    renderIndicators(document.getElementById("indSearch").value);
  };
});

// Watchlist & Drawings (SQLite)
async function loadWatchlist() {
  const res = await fetch("/api/watchlist");
  const items = await res.json();
  document.getElementById("watchlistItems").innerHTML = items.map(it => `
    <div class="wl-row">
      <span onclick="selectSymbol('${it.symbol}')" style="cursor:pointer;">
        <strong>${it.name}</strong> <small style="color:#64748b">${it.exchange}</small>
      </span>
      <button onclick="removeWatchlist('${it.symbol}')" style="border:none;background:none;color:#e11d48;cursor:pointer;">✕</button>
    </div>`).join("");
}

async function addCurrentToWatchlist() {
  const ex = currentSymbol.endsWith(".BO") ? "BSE" : "NSE";
  await fetch("/api/watchlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol: currentSymbol, name: currentSymbol.replace(".NS", "").replace(".BO", ""), exchange: ex })
  });
  loadWatchlist();
}

async function removeWatchlist(symbol) {
  await fetch(`/api/watchlist/${encodeURIComponent(symbol)}`, { method: "DELETE" });
  loadWatchlist();
}

const MAGNET_MODES = ["normal", "weak_magnet", "strong_magnet"];
let magnetIdx = 0;
let drawingsLocked = false;
let drawingsVisible = true;
let undoStack = [];
let redoStack = [];

function setLucideBtnIcon(btnId, iconName, extraClass = "") {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  const cls = extraClass ? ` class="${extraClass}"` : "";
  btn.innerHTML = `<i data-lucide="${iconName}"${cls}></i>`;
}

function updateDrawingButtons() {
  const magnetBtn = document.getElementById("magnetBtn");
  const mode = MAGNET_MODES[magnetIdx];
  if (magnetBtn) {
    magnetBtn.classList.remove("magnet-weak", "magnet-strong");
    if (mode === "weak_magnet") magnetBtn.classList.add("magnet-weak");
    else if (mode === "strong_magnet") magnetBtn.classList.add("magnet-strong");
    magnetBtn.title = mode === "normal" ? "Magnet: Off" : mode === "weak_magnet" ? "Magnet: Weak" : "Magnet: Strong";
  }

  const lockBtn = document.getElementById("lockBtn");
  if (lockBtn) {
    lockBtn.classList.toggle("active", drawingsLocked);
    lockBtn.title = drawingsLocked ? "Unlock Drawings" : "Lock Drawings";
    setLucideBtnIcon("lockBtn", drawingsLocked ? "lock" : "unlock");
  }

  const visBtn = document.getElementById("visBtn");
  if (visBtn) {
    visBtn.classList.toggle("active", !drawingsVisible);
    visBtn.title = drawingsVisible ? "Hide Drawings" : "Show Drawings";
    setLucideBtnIcon("visBtn", drawingsVisible ? "eye" : "eye-off");
  }

  const undoBtn = document.getElementById("undoBtn");
  const redoBtn = document.getElementById("redoBtn");
  if (undoBtn) undoBtn.disabled = undoStack.length === 0;
  if (redoBtn) redoBtn.disabled = redoStack.length === 0;

  if (typeof lucide !== "undefined") lucide.createIcons();
}

async function persistOverlay(ov) {
  const saved = { id: ov.id, name: ov.name, points: ov.points, extendData: ov.extendData };
  const idx = undoStack.findIndex((item) => item.id === ov.id);
  if (idx >= 0) undoStack[idx] = saved;
  else undoStack.push(saved);
  await fetch("/api/drawings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: ov.id, symbol: currentSymbol, tf: currentTf, overlay: saved }),
  });
}

function buildDrawingOverlayConfig(baseCfg) {
  return {
    ...baseCfg,
    groupId: "user_drawings",
    mode: MAGNET_MODES[magnetIdx],
    lock: drawingsLocked,
    visible: drawingsVisible,
    onPressedMoveEnd: async (event) => {
      await persistOverlay(event.overlay);
    },
  };
}

async function loadDrawings() {
  if (!chart) return;
  chart.removeOverlay({ groupId: "user_drawings" });
  const res = await fetch(`/api/drawings/${encodeURIComponent(currentSymbol)}?tf=${currentTf}`);
  const rows = await res.json();
  undoStack = [];
  redoStack = [];
  rows.forEach((r) => {
    const ov = r.overlay;
    undoStack.push(ov);
    chart.createOverlay(buildDrawingOverlayConfig(ov), "candle_pane");
  });
  updateDrawingButtons();
}

function startDraw(type) {
  if (!chart) return;
  let extendData;
  if (type === "simpleAnnotation" || type === "simpleTag") {
    const promptMsg = type === "simpleAnnotation" ? "Enter note text:" : "Enter tag label:";
    const text = prompt(promptMsg, type === "simpleAnnotation" ? "Note" : "Tag");
    if (text === null) return;
    extendData = text || (type === "simpleAnnotation" ? "Note" : "Tag");
  }

  document.querySelectorAll(".draw-btn[data-draw]").forEach((b) => {
    b.classList.toggle("active", b.dataset.draw === type);
  });

  const cfg = buildDrawingOverlayConfig({
    name: type,
    onDrawEnd: async (event) => {
      document.querySelectorAll(".draw-btn[data-draw]").forEach((b) => b.classList.remove("active"));
      redoStack = [];
      await persistOverlay(event.overlay);
      updateDrawingButtons();
    },
  });
  if (extendData !== undefined) cfg.extendData = extendData;
  chart.createOverlay(cfg, "candle_pane");
}

function cycleMagnetMode() {
  magnetIdx = (magnetIdx + 1) % MAGNET_MODES.length;
  chart.overrideOverlay({ groupId: "user_drawings", mode: MAGNET_MODES[magnetIdx] });
  updateDrawingButtons();
}

function toggleLockDrawings() {
  drawingsLocked = !drawingsLocked;
  chart.overrideOverlay({ groupId: "user_drawings", lock: drawingsLocked });
  updateDrawingButtons();
}

function toggleVisibleDrawings() {
  drawingsVisible = !drawingsVisible;
  chart.overrideOverlay({ groupId: "user_drawings", visible: drawingsVisible });
  updateDrawingButtons();
}

async function undoDrawing() {
  if (!undoStack.length) return;
  const ov = undoStack.pop();
  redoStack.push(ov);
  chart.removeOverlay({ id: ov.id });
  updateDrawingButtons();
  await fetch(`/api/drawings/item/${encodeURIComponent(ov.id)}`, { method: "DELETE" });
}

async function redoDrawing() {
  if (!redoStack.length) return;
  const ov = redoStack.pop();
  undoStack.push(ov);
  chart.createOverlay(buildDrawingOverlayConfig(ov), "candle_pane");
  updateDrawingButtons();
  await fetch("/api/drawings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: ov.id, symbol: currentSymbol, tf: currentTf, overlay: ov }),
  });
}

async function clearDrawings() {
  chart.removeOverlay({ groupId: "user_drawings" });
  undoStack = [];
  redoStack = [];
  updateDrawingButtons();
  await fetch(`/api/drawings/${encodeURIComponent(currentSymbol)}?tf=${currentTf}`, { method: "DELETE" });
}

function takeSnapshot() {
  if (!chart) return;
  const isDark = document.body.classList.contains("dark");
  const url = chart.getConvertPictureUrl(true, "png", isDark ? "#131b2e" : "#ffffff");
  const a = document.createElement("a");
  a.href = url;
  a.download = `${currentSymbol.replace(/[^a-zA-Z0-9_-]/g, "_")}_${currentRange || currentTf}.png`;
  a.click();
}

// Strategy Backtester Drawer
function toggleStrategyDrawer(force) {
  const drawer = document.getElementById("strategyDrawer");
  if (!drawer) return;
  const show = typeof force === "boolean" ? force : drawer.classList.contains("hidden");
  drawer.classList.toggle("hidden", !show);
  resizeVisibleCharts();
}

function clearStrategyMarkers() {
  if (chart) chart.removeOverlay({ groupId: "strategy_markers" });
}

function fmtTime(tsMs) {
  return new Date(tsMs).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function runSelectedStrategy() {
  const strategy = document.getElementById("stratSelect").value;
  const capital = Number(document.getElementById("stratCapital").value) || 1000000;
  const commission = Number(document.getElementById("stratComm").value) || 0;
  const btn = document.getElementById("runStratBtn");
  btn.disabled = true;
  btn.innerText = "Running...";

  try {
    const res = await fetch("/api/strategy/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        symbol: currentSymbol,
        tf: currentTf,
        range_key: currentRange,
        strategy,
        capital,
        commission,
        params: {},
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.detail || "Backtest failed.");
      return;
    }

    const data = await res.json();
    const setKpi = (elId, text, val) => {
      const el = document.getElementById(elId);
      el.innerText = text;
      el.classList.remove("pos", "neg");
      if (typeof val === "number") el.classList.add(val >= 0 ? "pos" : "neg");
    };

    setKpi("kpiReturn", `${data.return_pct >= 0 ? "+" : ""}${data.return_pct}%`, data.return_pct);
    setKpi("kpiBuyHold", `${data.buy_hold_pct >= 0 ? "+" : ""}${data.buy_hold_pct}%`, data.buy_hold_pct);
    document.getElementById("kpiWinRate").innerText = `${data.win_rate}%`;
    document.getElementById("kpiTrades").innerText = data.num_trades;
    setKpi("kpiMaxDD", `${data.max_drawdown_pct}%`, data.max_drawdown_pct);
    document.getElementById("kpiSharpe").innerText = data.sharpe_ratio;
    document.getElementById("kpiEquity").innerText = `₹${data.final_equity.toLocaleString("en-IN")}`;

    const tbody = document.getElementById("stratTradesBody");
    clearStrategyMarkers();

    if (!data.trades.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="sd-empty">No trades triggered for ${strategy} on this period.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.trades.map((t, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${t.size}</td>
        <td>${fmtTime(t.entry_time)}</td>
        <td>${t.entry_price.toLocaleString("en-IN")}</td>
        <td>${fmtTime(t.exit_time)}</td>
        <td>${t.exit_price.toLocaleString("en-IN")}</td>
        <td class="${t.pnl >= 0 ? "pos" : "neg"}">${t.pnl >= 0 ? "+" : ""}${t.pnl.toLocaleString("en-IN")}</td>
      </tr>`).join("");

    data.trades.forEach((t) => {
      chart.createOverlay({
        name: "simpleTag",
        groupId: "strategy_markers",
        lock: true,
        points: [{ timestamp: t.entry_time, value: t.entry_price }],
        extendData: "▲ BUY",
        styles: {
          line: { color: "#0d9488" },
          text: { color: "#ffffff", backgroundColor: "#0d9488", borderColor: "#0d9488" },
        },
      }, "candle_pane");
      chart.createOverlay({
        name: "simpleTag",
        groupId: "strategy_markers",
        lock: true,
        points: [{ timestamp: t.exit_time, value: t.exit_price }],
        extendData: "▼ SELL",
        styles: {
          line: { color: "#e11d48" },
          text: { color: "#ffffff", backgroundColor: "#e11d48", borderColor: "#e11d48" },
        },
      }, "candle_pane");
    });
  } finally {
    btn.disabled = false;
    btn.innerText = "Run Backtest";
  }
}

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen();
  else document.exitFullscreen();
}

function applyChartTheme(isDark) {
  const styles = getChartThemeStyles(isDark);
  chartSlots.forEach((slot) => {
    if (slot.chart) slot.chart.setStyles(styles);
  });
}

// ---------------------------------------------------------
// RIGHT SIDEBAR TABS, TOASTS, ALERTS, PAPER TRADING, SCREENER
// ---------------------------------------------------------
function switchRightTab(tab) {
  document.querySelectorAll("#rbTabs .rb-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  ["watchlist", "alerts", "paper", "screener"].forEach((t) => {
    const el = document.getElementById(`tab-${t}`);
    if (el) el.classList.toggle("hidden", t !== tab);
  });
  if (tab === "alerts") loadAlerts();
  if (tab === "paper") loadPaperPortfolio();
}

function showToast(msg, kind = "info") {
  const box = document.getElementById("toastContainer");
  if (!box) return;
  const div = document.createElement("div");
  div.className = `toast ${kind}`;
  div.innerText = msg;
  box.appendChild(div);
  setTimeout(() => div.remove(), 5000);
}

// ALERTS
const COND_LABELS = {
  price_above: "Price ≥",
  price_below: "Price ≤",
  rsi_above: "RSI ≥",
  rsi_below: "RSI ≤",
};

function renderAlertsList(rows) {
  const el = document.getElementById("alertsList");
  if (!el) return;
  if (!rows.length) {
    el.innerHTML = `<div class="sd-empty" style="padding:12px;">No alerts set yet.</div>`;
    return;
  }
  el.innerHTML = rows.map((a) => `
    <div class="side-item">
      <div class="side-item-main">
        <div><strong>${a.symbol}</strong> · ${COND_LABELS[a.condition] || a.condition} <span class="mono">${a.target_value}</span></div>
        <div class="side-sub">${a.active ? "Monitoring every 30s" : `Triggered ${a.triggered_at || ""}`}</div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <span class="alert-badge ${a.active ? "on" : "hit"}">${a.active ? "ON" : "HIT"}</span>
        <button onclick="deleteAlert('${a.id}')" style="border:none;background:none;color:var(--down);cursor:pointer;">✕</button>
      </div>
    </div>`).join("");
}

async function loadAlerts() {
  const res = await fetch("/api/alerts");
  if (!res.ok) return;
  renderAlertsList(await res.json());
}

async function createAlert() {
  const condition = document.getElementById("alertCond").value;
  const target_value = Number(document.getElementById("alertTarget").value);
  if (!Number.isFinite(target_value)) {
    showToast("Enter a valid numeric target value.", "err");
    return;
  }
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
  const res = await fetch("/api/alerts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol: currentSymbol, condition, target_value }),
  });
  if (res.ok) {
    document.getElementById("alertTarget").value = "";
    showToast(`Alert created for ${currentSymbol}`, "ok");
    loadAlerts();
  }
}

async function deleteAlert(id) {
  await fetch(`/api/alerts/${encodeURIComponent(id)}`, { method: "DELETE" });
  loadAlerts();
}

async function checkAlertsNow() {
  try {
    const res = await fetch("/api/alerts/check", { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    if (data.triggered && data.triggered.length) {
      data.triggered.forEach((t) => {
        const msg = `ALERT: ${t.symbol} ${COND_LABELS[t.condition] || t.condition} ${t.target_value} (Actual: ${t.actual_value})`;
        showToast(msg, "ok");
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("ArthaView Alert", { body: msg });
        }
      });
    }
    renderAlertsList(data.alerts || []);
  } catch (_) {}
}

// PAPER TRADING & JOURNAL
function renderPaperPortfolio(data) {
  const cashText = `₹${data.cash.toLocaleString("en-IN")}`;
  const hdrCash = document.getElementById("hdrPaperCash");
  if (hdrCash) hdrCash.innerText = cashText;
  const elCash = document.getElementById("paperCash");
  if (elCash) elCash.innerText = cashText;
  const elEq = document.getElementById("paperEquity");
  if (elEq) elEq.innerText = `₹${data.equity.toLocaleString("en-IN")}`;
  const elUnr = document.getElementById("paperUnrealized");
  if (elUnr) {
    elUnr.innerText = `${data.total_unrealized_pnl >= 0 ? "+" : ""}₹${data.total_unrealized_pnl.toLocaleString("en-IN")}`;
    elUnr.className = `mono ${data.total_unrealized_pnl >= 0 ? "pos" : "neg"}`;
  }

  const posEl = document.getElementById("paperPositions");
  if (posEl) {
    posEl.innerHTML = data.positions.length
      ? data.positions.map((p) => `
          <div class="side-item">
            <div class="side-item-main" onclick="selectSymbol('${p.symbol}')" style="cursor:pointer;">
              <div><strong>${p.symbol}</strong> · ${p.qty} @ ${p.avg_price.toLocaleString("en-IN")}</div>
              <div class="side-sub">LTP ${p.ltp.toLocaleString("en-IN")} · <span class="${p.unrealized_pnl >= 0 ? "pos" : "neg"}">${p.unrealized_pnl >= 0 ? "+" : ""}₹${p.unrealized_pnl.toLocaleString("en-IN")} (${p.unrealized_pct}%)</span></div>
            </div>
            <button class="mini-link danger" onclick="closePaperPosition('${p.symbol}', ${p.qty}, ${p.ltp})">Close</button>
          </div>`).join("")
      : `<div class="sd-empty" style="padding:10px;">No open positions.</div>`;
  }

  const trEl = document.getElementById("paperTrades");
  if (trEl) {
    trEl.innerHTML = data.trades.length
      ? data.trades.map((t) => `
          <div class="side-item">
            <div class="side-item-main">
              <div><strong class="${t.side === "BUY" ? "pos" : "neg"}">${t.side}</strong> ${t.symbol} × ${t.qty} @ ₹${t.price.toLocaleString("en-IN")}</div>
              <div class="side-sub">${t.executed_at}</div>
            </div>
            ${t.pnl !== null && t.pnl !== undefined ? `<span class="mono ${t.pnl >= 0 ? "pos" : "neg"}">${t.pnl >= 0 ? "+" : ""}₹${t.pnl.toLocaleString("en-IN")}</span>` : ""}
          </div>`).join("")
      : `<div class="sd-empty" style="padding:10px;">No trades yet.</div>`;
  }
}

async function loadPaperPortfolio() {
  const res = await fetch("/api/paper");
  if (!res.ok) return;
  renderPaperPortfolio(await res.json());
}

async function placeQuickPaperOrder(side, overrideSymbol = null, overrideQty = null, overridePrice = null) {
  const symbol = overrideSymbol || currentSymbol;
  const qty = overrideQty || parseInt(document.getElementById("paperQty").value, 10) || 1;
  const price = overridePrice || currentLivePrice;
  const res = await fetch("/api/paper/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol, side, qty, price }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    showToast(err.detail || "Order failed.", "err");
    return;
  }
  const data = await res.json();
  renderPaperPortfolio(data);
  showToast(`Paper ${side}: ${qty} ${symbol}`, "ok");
}

function closePaperPosition(symbol, qty, price) {
  placeQuickPaperOrder("SELL", symbol, qty, price);
}

async function resetPaperAccount() {
  const res = await fetch("/api/paper/reset", { method: "POST" });
  if (res.ok) {
    renderPaperPortfolio(await res.json());
    showToast("Paper account reset to ₹10,00,000.", "ok");
  }
}

// NSE STOCK SCREENER
let screenerRows = [];
let screenerSortKey = "chg_pct";
let screenerSortAsc = false;

async function runScreener() {
  const filter = document.getElementById("screenerFilter").value;
  const btn = document.getElementById("scanBtn");
  btn.disabled = true;
  btn.innerText = "...";
  try {
    const res = await fetch(`/api/screener?filter=${encodeURIComponent(filter)}`);
    if (!res.ok) {
      showToast("Screener scan failed.", "err");
      return;
    }
    const data = await res.json();
    screenerRows = data.results || [];
    renderScreenerTable();
  } finally {
    btn.disabled = false;
    btn.innerText = "Scan";
  }
}

function sortScreener(key) {
  if (screenerSortKey === key) screenerSortAsc = !screenerSortAsc;
  else { screenerSortKey = key; screenerSortAsc = key === "short"; }
  renderScreenerTable();
}

function renderScreenerTable() {
  const tbody = document.getElementById("screenerBody");
  if (!tbody) return;
  if (!screenerRows.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="sd-empty">No stocks matched this filter.</td></tr>`;
    return;
  }
  const sorted = [...screenerRows].sort((a, b) => {
    const va = a[screenerSortKey] ?? -Infinity;
    const vb = b[screenerSortKey] ?? -Infinity;
    if (typeof va === "string") return screenerSortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    return screenerSortAsc ? va - vb : vb - va;
  });
  tbody.innerHTML = sorted.map((r) => `
    <tr class="scr-row" onclick="selectSymbol('${r.symbol}')">
      <td><strong>${r.short}</strong></td>
      <td>${r.price.toLocaleString("en-IN")}</td>
      <td class="${r.chg_pct >= 0 ? "pos" : "neg"}">${r.chg_pct >= 0 ? "+" : ""}${r.chg_pct}%</td>
      <td>${r.rsi ?? "--"}</td>
      <td>${r.vol_ratio}x</td>
    </tr>`).join("");
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem("arthaview_theme", isDark ? "dark" : "light");
  setLucideBtnIcon("themeBtn", isDark ? "sun" : "contrast", "icon-sm");
  if (typeof lucide !== "undefined") lucide.createIcons();
  applyChartTheme(isDark);
}

// UI Events
document.getElementById("tfBtn").onclick = () => {
  document.getElementById("tfMenu").classList.toggle("hidden");
  document.getElementById("candleMenu").classList.add("hidden");
  document.getElementById("layoutMenu").classList.add("hidden");
};
document.getElementById("candleBtn").onclick = () => {
  document.getElementById("candleMenu").classList.toggle("hidden");
  document.getElementById("tfMenu").classList.add("hidden");
  document.getElementById("layoutMenu").classList.add("hidden");
};
document.getElementById("layoutBtn").onclick = () => {
  document.getElementById("layoutMenu").classList.toggle("hidden");
  document.getElementById("tfMenu").classList.add("hidden");
  document.getElementById("candleMenu").classList.add("hidden");
};
document.getElementById("indBtn").onclick = () => {
  renderIndicators();
  document.getElementById("indModal").classList.remove("hidden");
};
document.getElementById("closeIndModal").onclick = () => document.getElementById("indModal").classList.add("hidden");
document.getElementById("indSearch").oninput = (e) => renderIndicators(e.target.value);

document.querySelectorAll("#rangeBar button").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll("#rangeBar button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    chartSlots[activeSlotIdx].range = btn.dataset.range;
    currentRange = btn.dataset.range;
    loadSlotData(activeSlotIdx);
  };
});

// Search (Ctrl+K)
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    searchInput.focus();
  }
});
searchInput.addEventListener("input", async () => {
  const q = searchInput.value.trim();
  if (!q) { searchResults.classList.add("hidden"); return; }
  const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
  const items = await res.json();
  searchResults.innerHTML = items.map(it =>
    `<div class="menu-item" onclick="pickSearch('${it.symbol}')" style="justify-content:space-between;">
      <span><strong>${it.short}</strong></span>
      <span style="font-size:11px;color:#64748b">${it.exchange}</span>
    </div>`).join("");
  searchResults.classList.remove("hidden");
});
function pickSearch(symbol) {
  searchResults.classList.add("hidden");
  searchInput.value = "";
  selectSymbol(symbol);
}

// Live IST Clock
setInterval(() => {
  document.getElementById("istClock").innerText = new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST";
}, 1000);

initChart();
if (localStorage.getItem("arthaview_theme") === "dark") {
  document.body.classList.add("dark");
  setLucideBtnIcon("themeBtn", "sun", "icon-sm");
  if (typeof lucide !== "undefined") lucide.createIcons();
  applyChartTheme(true);
}
loadWatchlist();
loadChartData();
loadPaperPortfolio();
loadAlerts();
setInterval(checkAlertsNow, 30000);
