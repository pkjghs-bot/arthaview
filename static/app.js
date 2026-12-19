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
  { id: "BBMA", name: "BBMA Trend (BB + MA5/10 + EMA50)", cat: "Trend", tab: "Indicators", side: "technicals", pane: "candle_pane", engine: "API:bbma" },
  { id: "BBMA_MOMENTUM", name: "BBMA Momentum (Trend Spread)", cat: "Momentum", tab: "Indicators", side: "technicals", pane: null, engine: "API:bbma_momentum" },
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
  renderChartLegend();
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
    if (slot.chart) slot.chart.removeOverlay({ groupId: "bbma_tags" });
    if (activeBackendIndicators.size > 0) {
      await Promise.all(
        [...activeBackendIndicators.entries()].map(async ([regName, apiName]) => {
          const resInd = await fetchApiIndicator(regName, apiName);
          const meta = activeIndMeta.find((x) => x.regName === regName);
          if (meta) {
            if (resInd.ok && resInd.data.rows.length) {
              const lastVals = resInd.data.rows[resInd.data.rows.length - 1].values;
              const keys = meta.lines ? meta.lines.map((l) => l.key || l.name) : resInd.data.lines;
              meta.valuesText = keys.slice(0, 6).map((ln, idx) => {
                const c = meta.lines?.[idx]?.color || "#4f46e5";
                const v = lastVals[ln];
                return v != null ? `<span style="color:${c}">${Number(v).toFixed(2)}</span>` : "";
              }).join("");
            } else {
              meta.valuesText = "";
            }
          }
        })
      );
      renderChartLegend();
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

// Track chart symbol & active indicators for the floating hide/show legend
let candlesVisible = true;
let activeIndMeta = []; // [{ id, name, regName, pane, visible, valuesText }]

const BBMA_COLORS = {
  BB_Mid: "#2563eb",
  BB_Upper: "#3b82f6",
  BB_Lower: "#3b82f6",
  MA5_High: "#dc2626",
  MA10_High: "#eab308",
  MA5_Low: "#7e22ce",
  MA10_Low: "#ea580c",
  EMA50: "#f97316",
};

function renderChartLegend() {
  const el = document.getElementById("chartLegend");
  if (!el) return;

  const tfDisplay = currentRange || currentTf;
  const symHtml = `
    <div class="legend-pill ${candlesVisible ? "" : "is-hidden"}">
      <span class="legend-title">${currentSymbol} · ${tfDisplay}</span>
      <span class="legend-actions">
        <button class="legend-btn" onclick="toggleCandlesVisibility()" title="${candlesVisible ? "Hide Share" : "Show Share"}">
          <i data-lucide="${candlesVisible ? "eye" : "eye-off"}" class="icon-sm"></i>
        </button>
        <button class="legend-btn" onclick="openSymbolSettings()" title="Symbol Settings">
          <i data-lucide="settings" class="icon-sm"></i>
        </button>
      </span>
    </div>
  `;

  const indsHtml = activeIndMeta.map((ind) => `
    <div class="legend-pill ${ind.visible ? "" : "is-hidden"}">
      <span class="legend-title">${ind.name}</span>
      ${ind.valuesText && (!ind.cfg || ind.cfg.showStatusValues !== false) ? `<span class="legend-vals">${ind.valuesText}</span>` : ""}
      <span class="legend-actions">
        <button class="legend-btn" onclick="toggleIndicatorVisibility('${ind.id}')" title="${ind.visible ? "Hide Indicator" : "Show Indicator"}">
          <i data-lucide="${ind.visible ? "eye" : "eye-off"}" class="icon-sm"></i>
        </button>
        <button class="legend-btn" onclick="openIndSettings('${ind.id}')" title="Indicator Settings">
          <i data-lucide="settings" class="icon-sm"></i>
        </button>
        <button class="legend-btn del" onclick="removeIndicatorById('${ind.id}')" title="Remove Indicator">
          <i data-lucide="trash-2" class="icon-sm"></i>
        </button>
      </span>
    </div>
  `).join("");

  el.innerHTML = symHtml + indsHtml;
  if (window.lucide) lucide.createIcons();
}

const DEFAULT_SYM_SETTINGS = {
  styleType: "candle_solid",
  priceSource: "close",
  lineColor: "#be185d",
  priceLine: true,
  minTick: "default",
  vis: {
    ticks: true,
    minutes: true, minFrom: 1, minTo: 59,
    hours: true, hourFrom: 1, hourTo: 24,
    days: true, dayFrom: 1, dayTo: 366,
    weeks: true, weekFrom: 1, weekTo: 52,
    months: true, monthFrom: 1, monthTo: 12,
  },
};

let symSettings = JSON.parse(localStorage.getItem("arthaview_sym_settings") || "null") || structuredClone(DEFAULT_SYM_SETTINGS);

function readSymbolSettingsForm() {
  return {
    styleType: document.getElementById("ssStyleType").value,
    priceSource: document.getElementById("ssPriceSource").value,
    lineColor: document.getElementById("ssLineColor").value,
    priceLine: document.getElementById("ssPriceLine").checked,
    minTick: document.getElementById("ssMinTick").value,
    vis: {
      ticks: document.getElementById("visTicks").checked,
      minutes: document.getElementById("visMinutes").checked,
      minFrom: parseInt(document.getElementById("visMinFrom").value, 10) || 1,
      minTo: parseInt(document.getElementById("visMinTo").value, 10) || 59,
      hours: document.getElementById("visHours").checked,
      hourFrom: parseInt(document.getElementById("visHourFrom").value, 10) || 1,
      hourTo: parseInt(document.getElementById("visHourTo").value, 10) || 24,
      days: document.getElementById("visDays").checked,
      dayFrom: parseInt(document.getElementById("visDayFrom").value, 10) || 1,
      dayTo: parseInt(document.getElementById("visDayTo").value, 10) || 366,
      weeks: document.getElementById("visWeeks").checked,
      weekFrom: parseInt(document.getElementById("visWeekFrom").value, 10) || 1,
      weekTo: parseInt(document.getElementById("visWeekTo").value, 10) || 52,
      months: document.getElementById("visMonths").checked,
      monthFrom: parseInt(document.getElementById("visMonthFrom").value, 10) || 1,
      monthTo: parseInt(document.getElementById("visMonthTo").value, 10) || 12,
    },
  };
}

function openSymbolSettings() {
  document.getElementById("symSettingsTitle").textContent = currentSymbol;
  document.getElementById("ssSymbolInput").value = currentSymbol;
  document.getElementById("ssStyleType").value = symSettings.styleType;
  document.getElementById("ssPriceSource").value = symSettings.priceSource;
  document.getElementById("ssLineColor").value = symSettings.lineColor;
  document.getElementById("ssPriceLine").checked = symSettings.priceLine;
  document.getElementById("ssMinTick").value = symSettings.minTick;

  const v = symSettings.vis;
  document.getElementById("visTicks").checked = v.ticks;
  document.getElementById("visMinutes").checked = v.minutes;
  document.getElementById("visMinFrom").value = v.minFrom;
  document.getElementById("visMinTo").value = v.minTo;
  document.getElementById("visHours").checked = v.hours;
  document.getElementById("visHourFrom").value = v.hourFrom;
  document.getElementById("visHourTo").value = v.hourTo;
  document.getElementById("visDays").checked = v.days;
  document.getElementById("visDayFrom").value = v.dayFrom;
  document.getElementById("visDayTo").value = v.dayTo;
  document.getElementById("visWeeks").checked = v.weeks;
  document.getElementById("visWeekFrom").value = v.weekFrom;
  document.getElementById("visWeekTo").value = v.weekTo;
  document.getElementById("visMonths").checked = v.months;
  document.getElementById("visMonthFrom").value = v.monthFrom;
  document.getElementById("visMonthTo").value = v.monthTo;

  document.getElementById("ssDefaultsMenu").classList.add("hidden");
  document.getElementById("symbolSettingsModal").classList.remove("hidden");
  if (window.lucide) lucide.createIcons();
}

function closeSymbolSettings() {
  document.getElementById("symbolSettingsModal").classList.add("hidden");
}

function switchSymTab(tab) {
  document.querySelectorAll(".ss-tab").forEach((b) => b.classList.toggle("active", b.dataset.sstab === tab));
  ["inputs", "style", "visibility"].forEach((t) => {
    document.getElementById(`ss-tab-${t}`).classList.toggle("hidden", t !== tab);
  });
}

function toggleSsDefaults() {
  document.getElementById("ssDefaultsMenu").classList.toggle("hidden");
}

function resetSymbolSettings() {
  symSettings = structuredClone(DEFAULT_SYM_SETTINGS);
  openSymbolSettings();
}

function saveDefaultSymbolSettings() {
  symSettings = readSymbolSettingsForm();
  localStorage.setItem("arthaview_sym_settings", JSON.stringify(symSettings));
  document.getElementById("ssDefaultsMenu").classList.add("hidden");
}

function isSeriesVisibleForTf(tf, vis) {
  const m = /^(\d+)([mhdDWM])$/.exec(tf);
  if (!m) return true;
  const val = parseInt(m[1], 10);
  const unit = m[2];
  if (unit === "m") return vis.minutes && val >= vis.minFrom && val <= vis.minTo;
  if (unit === "h") return vis.hours && val >= vis.hourFrom && val <= vis.hourTo;
  if (unit === "d" || unit === "D") return vis.days && val >= vis.dayFrom && val <= vis.dayTo;
  if (unit === "W") return vis.weeks && val >= vis.weekFrom && val <= vis.weekTo;
  if (unit === "M") return vis.months && val >= vis.monthFrom && val <= vis.monthTo;
  return true;
}

function applySymbolSettings() {
  const newSym = document.getElementById("ssSymbolInput").value.trim().toUpperCase();
  symSettings = readSymbolSettingsForm();

  if (chart) {
    const typeMap = { candle_solid: "candle_solid", area: "area", line: "area", ohlc: "ohlc" };
    const mappedType = typeMap[symSettings.styleType] || "candle_solid";
    chartSlots[activeSlotIdx].candleMode = mappedType;
    currentCandleMode = mappedType;
    chart.setStyles({
      candle: {
        type: mappedType,
        area: {
          lineColor: symSettings.lineColor,
          backgroundColor: symSettings.styleType === "line" ? "rgba(0,0,0,0)" : "rgba(190, 24, 93, 0.08)",
        },
        priceMark: {
          last: { show: symSettings.priceLine },
        },
      },
    });
    if (symSettings.minTick !== "default") {
      chart.setPriceVolumePrecision(parseInt(symSettings.minTick, 10), 0);
    }
    const shouldShow = isSeriesVisibleForTf(currentTf, symSettings.vis);
    if (shouldShow !== candlesVisible) toggleCandlesVisibility();
  }

  closeSymbolSettings();
  if (newSym && newSym !== currentSymbol) {
    selectSymbol(newSym);
  }
}

function toggleCandlesVisibility() {
  candlesVisible = !candlesVisible;
  if (!chart) return;
  chart.setStyles({
    candle: {
      bar: {
        upColor: candlesVisible ? "#0d9488" : "rgba(0,0,0,0)",
        downColor: candlesVisible ? "#e11d48" : "rgba(0,0,0,0)",
        noChangeColor: candlesVisible ? "#64748b" : "rgba(0,0,0,0)",
        upBorderColor: candlesVisible ? "#0d9488" : "rgba(0,0,0,0)",
        downBorderColor: candlesVisible ? "#e11d48" : "rgba(0,0,0,0)",
        noChangeBorderColor: candlesVisible ? "#64748b" : "rgba(0,0,0,0)",
        upWickColor: candlesVisible ? "#0d9488" : "rgba(0,0,0,0)",
        downWickColor: candlesVisible ? "#e11d48" : "rgba(0,0,0,0)",
        noChangeWickColor: candlesVisible ? "#64748b" : "rgba(0,0,0,0)",
      },
    },
  });
  renderChartLegend();
}

function toggleIndicatorVisibility(id) {
  const ind = activeIndMeta.find((x) => x.id === id);
  if (!ind || !chart) return;
  ind.visible = !ind.visible;
  chart.overrideIndicator({
    name: ind.regName,
    visible: ind.visible,
  }, ind.pane || undefined);
  renderChartLegend();
}

function removeIndicatorById(id) {
  const ind = activeIndMeta.find((x) => x.id === id);
  if (!ind || !chart) return;
  chart.removeIndicator(ind.pane || undefined, ind.regName);
  if (id === "BBMA") {
    chart.removeOverlay({ groupId: "bbma_tags" });
  }
  activeBackendIndicators.delete(ind.regName);
  activeIndMeta = activeIndMeta.filter((x) => x.id !== id);
  renderChartLegend();
}

function upsertActiveIndMeta(id, name, regName, pane, valuesText = "", extra = {}) {
  const existing = activeIndMeta.find((x) => x.id === id);
  if (existing) {
    existing.name = name;
    existing.regName = regName;
    existing.pane = pane;
    existing.visible = true;
    existing.valuesText = valuesText;
    if (extra.lines) existing.lines = extra.lines;
    if (extra.params) existing.params = extra.params;
  } else {
    activeIndMeta.push({
      id,
      name,
      regName,
      pane,
      visible: true,
      valuesText,
      lines: extra.lines || null,
      params: extra.params || null,
    });
  }
  renderChartLegend();
}

let editingIndId = null;

function hexToRgba(hex, opacity = 100) {
  const clean = (hex || "#4f46e5").replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16) || 79;
  const g = parseInt(clean.substring(2, 4), 16) || 70;
  const b = parseInt(clean.substring(4, 6), 16) || 229;
  const a = Math.max(0, Math.min(100, Number(opacity))) / 100;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

const BBMA_FULL_STYLE = {
  lines: [
    { key: "Mid_BB",   name: "Mid BB",    color: "#2563eb", size: 2, show: true,  opacity: 100, dash: "solid",  plotType: "line" },
    { key: "Top_BB",   name: "Top BB",    color: "#3b82f6", size: 1, show: true,  opacity: 100, dash: "solid",  plotType: "line" },
    { key: "Low_BB",   name: "Low BB",    color: "#3b82f6", size: 1, show: true,  opacity: 100, dash: "solid",  plotType: "line" },
    { key: "Dev1_Top", name: "Dev 1 Top", color: "#60a5fa", size: 1, show: false, opacity: 70,  dash: "dotted", plotType: "line" },
    { key: "Dev1_Low", name: "Dev 1 Low", color: "#60a5fa", size: 1, show: false, opacity: 70,  dash: "dotted", plotType: "line" },
    { key: "Dev2_Top", name: "Dev 2 Top", color: "#93c5fd", size: 1, show: false, opacity: 70,  dash: "dotted", plotType: "line" },
    { key: "Dev2_Low", name: "Dev 2 Low", color: "#93c5fd", size: 1, show: false, opacity: 70,  dash: "dotted", plotType: "line" },
    { key: "MAHI_5",   name: "MAHI 5",    color: "#dc2626", size: 2, show: true,  opacity: 100, dash: "solid",  plotType: "line" },
    { key: "MAHI_10",  name: "MAHI 10",   color: "#eab308", size: 1, show: true,  opacity: 100, dash: "solid",  plotType: "line" },
    { key: "MALO_5",   name: "MALO 5",    color: "#7e22ce", size: 2, show: true,  opacity: 100, dash: "solid",  plotType: "line" },
    { key: "MALO_10",  name: "MALO 10",   color: "#ea580c", size: 1, show: true,  opacity: 100, dash: "solid",  plotType: "line" },
    { key: "EMA_50",   name: "EMA 50",    color: "#f97316", size: 2, show: true,  opacity: 100, dash: "solid",  plotType: "line" },
  ],
  signals: [
    { key: "CSD_Up",        name: "CSD Up",        short: "CSD",  show: true,  color: "#0d9488", location: "below_bar", shape: "triangle_up" },
    { key: "CSD_Down",      name: "CSD Down",      short: "CSD",  show: true,  color: "#e11d48", location: "above_bar", shape: "triangle_down" },
    { key: "Extreme_Up",    name: "Extreme Up",    short: "EXT",  show: true,  color: "#0d9488", location: "below_bar", shape: "label" },
    { key: "Extreme_Down",  name: "Extreme Down",  short: "EXT",  show: true,  color: "#e11d48", location: "above_bar", shape: "label" },
    { key: "Momentum_Up",   name: "Momentum Up",   short: "MOM",  show: false, color: "#2563eb", location: "above_bar", shape: "circle" },
    { key: "Momentum_Down", name: "Momentum Down", short: "MOM",  show: false, color: "#f97316", location: "below_bar", shape: "circle" },
    { key: "Fractal_Up",    name: "Fractal Up",    short: "FRAC", show: true,  color: "#eab308", location: "above_bar", shape: "triangle_down" },
    { key: "Fractal_Down",  name: "Fractal Down",  short: "FRAC", show: true,  color: "#eab308", location: "below_bar", shape: "triangle_up" },
  ],
  backgrounds: [
    { key: "bg_fractal", name: "Fractal Background", show: false, color: "#eab308", opacity: 8 },
    { key: "bg_bb",      name: "BB Background",      show: true,  color: "#3b82f6", opacity: 6 },
    { key: "bg_mahi",    name: "MAHI Background",    show: true,  color: "#e11d48", opacity: 10 },
    { key: "bg_malo",    name: "MALO Background",    show: true,  color: "#7e22ce", opacity: 10 },
  ],
};

function getIndDefaults(ind) {
  const saved = JSON.parse(localStorage.getItem(`arthaview_ind_cfg_${ind.id}`) || "null");
  if (saved) return saved;
  const baseLines = ind.id === "BBMA"
    ? BBMA_FULL_STYLE.lines
    : (ind.lines || [{ name: ind.name, color: "#4f46e5", size: 2, show: true }]);
  return {
    params: ind.params ? [...ind.params] : [14],
    precision: "default",
    showStatusValues: true,
    showPriceScale: true,
    lines: baseLines.map((l) => ({
      key: l.key,
      name: l.name,
      color: l.color || "#4f46e5",
      size: l.size || 2,
      show: l.show !== false,
      opacity: l.opacity ?? 100,
      dash: l.dash || "solid",
      plotType: l.plotType || "line",
    })),
    signals: ind.id === "BBMA" ? BBMA_FULL_STYLE.signals.map((s) => ({ ...s })) : [],
    backgrounds: ind.id === "BBMA" ? BBMA_FULL_STYLE.backgrounds.map((b) => ({ ...b })) : [],
    vis: {
      minutes: true, minFrom: 1, minTo: 59,
      hours: true, hourFrom: 1, hourTo: 24,
      days: true, dayFrom: 1, dayTo: 366,
      weeks: true, weekFrom: 1, weekTo: 52,
      months: true, monthFrom: 1, monthTo: 12,
    },
  };
}

function readIndSettingsForm(ind) {
  return {
    params: ind.cfg.params.map((_, idx) => {
      const el = document.getElementById(`isParam_${idx}`);
      return el ? Math.max(1, parseInt(el.value, 10) || 1) : 14;
    }),
    precision: document.getElementById("isPrecision").value,
    showStatusValues: document.getElementById("isShowStatusValues").checked,
    showPriceScale: document.getElementById("isShowPriceScale").checked,
    lines: ind.cfg.lines.map((ln, idx) => ({
      key: ln.key,
      name: ln.name,
      show: document.getElementById(`isLineShow_${idx}`).checked,
      color: document.getElementById(`isLineColor_${idx}`).value,
      plotType: document.getElementById(`isLineType_${idx}`).value,
      dash: document.getElementById(`isLineDash_${idx}`).value,
      size: parseFloat(document.getElementById(`isLineSize_${idx}`).value) || 2,
      opacity: parseInt(document.getElementById(`isLineOpacity_${idx}`).value, 10) || 100,
    })),
    signals: (ind.cfg.signals || []).map((sg, idx) => ({
      ...sg,
      show: document.getElementById(`isSigShow_${idx}`)?.checked ?? sg.show,
      color: document.getElementById(`isSigColor_${idx}`)?.value || sg.color,
      location: document.getElementById(`isSigLoc_${idx}`)?.value || sg.location,
      shape: document.getElementById(`isSigShape_${idx}`)?.value || sg.shape,
    })),
    backgrounds: (ind.cfg.backgrounds || []).map((bg, idx) => ({
      ...bg,
      show: document.getElementById(`isBgShow_${idx}`)?.checked ?? bg.show,
      color: document.getElementById(`isBgColor_${idx}`)?.value || bg.color,
      opacity: parseInt(document.getElementById(`isBgOp_${idx}`)?.value, 10) || bg.opacity,
    })),
    vis: {
      minutes: document.getElementById("isVisMinutes").checked,
      minFrom: parseInt(document.getElementById("isVisMinFrom").value, 10) || 1,
      minTo: parseInt(document.getElementById("isVisMinTo").value, 10) || 59,
      hours: document.getElementById("isVisHours").checked,
      hourFrom: parseInt(document.getElementById("isVisHourFrom").value, 10) || 1,
      hourTo: parseInt(document.getElementById("isVisHourTo").value, 10) || 24,
      days: document.getElementById("isVisDays").checked,
      dayFrom: parseInt(document.getElementById("isVisDayFrom").value, 10) || 1,
      dayTo: parseInt(document.getElementById("isVisDayTo").value, 10) || 366,
      weeks: document.getElementById("isVisWeeks").checked,
      weekFrom: parseInt(document.getElementById("isVisWeekFrom").value, 10) || 1,
      weekTo: parseInt(document.getElementById("isVisWeekTo").value, 10) || 52,
      months: document.getElementById("isVisMonths").checked,
      monthFrom: parseInt(document.getElementById("isVisMonthFrom").value, 10) || 1,
      monthTo: parseInt(document.getElementById("isVisMonthTo").value, 10) || 12,
    },
  };
}

function openIndSettings(id) {
  const ind = activeIndMeta.find((x) => x.id === id);
  if (!ind) return;
  editingIndId = id;
  if (!ind.cfg) ind.cfg = getIndDefaults(ind);

  document.getElementById("isModalTitle").textContent = `${ind.name} Settings`;

  // INPUTS tab
  const inputsPane = document.getElementById("is-tab-inputs");
  inputsPane.innerHTML = ind.cfg.params.map((val, idx) => `
    <div class="ss-row">
      <label for="isParam_${idx}">Length / Parameter ${idx + 1}</label>
      <input id="isParam_${idx}" type="number" class="ss-input" value="${val}" min="1" max="500" />
    </div>
  `).join("") || `<div style="color:var(--muted);font-size:13px;">No editable numeric inputs for this indicator.</div>`;

  // STYLE tab
  const stylePane = document.getElementById("is-tab-style");
  const linesHtml = ind.cfg.lines.map((ln, idx) => {
    const sz = Number(ln.size) || 2;
    return `
      <div class="is-style-card">
        <div class="ss-row" style="margin-bottom:8px;">
          <label class="ss-check">
            <input id="isLineShow_${idx}" type="checkbox" ${ln.show !== false ? "checked" : ""} />
            <strong>${ln.name}</strong>
          </label>
          <input id="isLineColor_${idx}" type="color" class="ss-color" value="${ln.color || "#4f46e5"}" />
        </div>
        <div class="is-style-grid">
          <select id="isLineType_${idx}" class="ss-num" title="Plot Type">
            <option value="line" ${ln.plotType === "line" ? "selected" : ""}>Line</option>
            <option value="bar" ${ln.plotType === "bar" ? "selected" : ""}>Bars</option>
            <option value="circle" ${ln.plotType === "circle" ? "selected" : ""}>Dots</option>
          </select>
          <select id="isLineDash_${idx}" class="ss-num" title="Line Style">
            <option value="solid" ${ln.dash === "solid" ? "selected" : ""}>Solid</option>
            <option value="dashed" ${ln.dash === "dashed" ? "selected" : ""}>Dashed</option>
            <option value="dotted" ${ln.dash === "dotted" ? "selected" : ""}>Dotted</option>
          </select>
          <select id="isLineSize_${idx}" class="ss-num" title="Thickness">
            <option value="1" ${sz === 1 ? "selected" : ""}>1px</option>
            <option value="1.5" ${sz === 1.5 ? "selected" : ""}>1.5px</option>
            <option value="2" ${sz === 2 ? "selected" : ""}>2px</option>
            <option value="3" ${sz === 3 ? "selected" : ""}>3px</option>
            <option value="4" ${sz === 4 ? "selected" : ""}>4px</option>
          </select>
          <div class="is-opacity-wrap" title="Opacity %">
            <input id="isLineOpacity_${idx}" type="range" min="10" max="100" value="${ln.opacity ?? 100}"
                   oninput="document.getElementById('isOpVal_${idx}').textContent = this.value + '%'" />
            <span id="isOpVal_${idx}">${ln.opacity ?? 100}%</span>
          </div>
        </div>
      </div>
    `;
  }).join("");

  const signalsHtml = (ind.cfg.signals || []).map((sg, idx) => `
    <div class="is-style-card">
      <div class="ss-row" style="margin-bottom:8px;">
        <label class="ss-check">
          <input id="isSigShow_${idx}" type="checkbox" ${sg.show ? "checked" : ""} />
          <strong>${sg.name}</strong>
        </label>
        <input id="isSigColor_${idx}" type="color" class="ss-color" value="${sg.color}" />
      </div>
      <div class="is-style-grid" style="grid-template-columns: 1fr 1fr;">
        <select id="isSigLoc_${idx}" class="ss-num">
          <option value="above_bar" ${sg.location === "above_bar" ? "selected" : ""}>Above bar</option>
          <option value="below_bar" ${sg.location === "below_bar" ? "selected" : ""}>Below bar</option>
        </select>
        <select id="isSigShape_${idx}" class="ss-num">
          <option value="label" ${sg.shape === "label" ? "selected" : ""}>Label</option>
          <option value="triangle_up" ${sg.shape === "triangle_up" ? "selected" : ""}>Triangle Up</option>
          <option value="triangle_down" ${sg.shape === "triangle_down" ? "selected" : ""}>Triangle Down</option>
          <option value="circle" ${sg.shape === "circle" ? "selected" : ""}>Circle</option>
        </select>
      </div>
    </div>
  `).join("");

  const bgHtml = (ind.cfg.backgrounds || []).map((bg, idx) => `
    <div class="ss-row">
      <label class="ss-check">
        <input id="isBgShow_${idx}" type="checkbox" ${bg.show ? "checked" : ""} />
        <span>${bg.name}</span>
      </label>
      <div style="display:flex; align-items:center; gap:8px;">
        <input id="isBgColor_${idx}" type="color" class="ss-color" value="${bg.color}" />
        <input id="isBgOp_${idx}" type="range" min="2" max="40" value="${bg.opacity}" style="width:72px;" />
      </div>
    </div>
  `).join("");

  const outputHtml = `
    <div style="border-top:1px solid var(--border); margin-top:12px; padding-top:12px;">
      <div class="ss-row">
        <label for="isPrecision">Precision</label>
        <select id="isPrecision" class="ss-input" style="width:140px;">
          <option value="default" ${ind.cfg.precision === "default" ? "selected" : ""}>Default</option>
          <option value="0" ${ind.cfg.precision === "0" ? "selected" : ""}>1</option>
          <option value="1" ${ind.cfg.precision === "1" ? "selected" : ""}>0.1</option>
          <option value="2" ${ind.cfg.precision === "2" ? "selected" : ""}>0.01</option>
          <option value="3" ${ind.cfg.precision === "3" ? "selected" : ""}>0.001</option>
          <option value="4" ${ind.cfg.precision === "4" ? "selected" : ""}>0.0001</option>
        </select>
      </div>
      <div class="ss-row">
        <label class="ss-check">
          <input id="isShowStatusValues" type="checkbox" ${ind.cfg.showStatusValues !== false ? "checked" : ""} />
          <span>Values in status line</span>
        </label>
      </div>
      <div class="ss-row">
        <label class="ss-check">
          <input id="isShowPriceScale" type="checkbox" ${ind.cfg.showPriceScale !== false ? "checked" : ""} />
          <span>Labels on price scale</span>
        </label>
      </div>
    </div>
  `;

  stylePane.innerHTML = linesHtml +
    (signalsHtml ? `<div style="margin:12px 0 8px;font-size:11px;font-weight:700;color:var(--muted);">SIGNALS &amp; SHAPES</div>` + signalsHtml : "") +
    (bgHtml ? `<div style="margin:12px 0 8px;font-size:11px;font-weight:700;color:var(--muted);">BACKGROUNDS</div>` + bgHtml : "") +
    outputHtml;

  // VISIBILITY tab
  const v = ind.cfg.vis;
  document.getElementById("isVisMinutes").checked = v.minutes;
  document.getElementById("isVisMinFrom").value = v.minFrom;
  document.getElementById("isVisMinTo").value = v.minTo;
  document.getElementById("isVisHours").checked = v.hours;
  document.getElementById("isVisHourFrom").value = v.hourFrom;
  document.getElementById("isVisHourTo").value = v.hourTo;
  document.getElementById("isVisDays").checked = v.days;
  document.getElementById("isVisDayFrom").value = v.dayFrom;
  document.getElementById("isVisDayTo").value = v.dayTo;
  document.getElementById("isVisWeeks").checked = v.weeks;
  document.getElementById("isVisWeekFrom").value = v.weekFrom;
  document.getElementById("isVisWeekTo").value = v.weekTo;
  document.getElementById("isVisMonths").checked = v.months;
  document.getElementById("isVisMonthFrom").value = v.monthFrom;
  document.getElementById("isVisMonthTo").value = v.monthTo;

  switchIndTab("style");
  document.getElementById("isDefaultsMenu").classList.add("hidden");
  document.getElementById("indSettingsModal").classList.remove("hidden");
  if (window.lucide) lucide.createIcons();
}

function closeIndSettings() {
  document.getElementById("indSettingsModal").classList.add("hidden");
  editingIndId = null;
}

function switchIndTab(tab) {
  document.querySelectorAll(".is-tab").forEach((b) => b.classList.toggle("active", b.dataset.istab === tab));
  ["inputs", "style", "visibility"].forEach((t) => {
    document.getElementById(`is-tab-${t}`).classList.toggle("hidden", t !== tab);
  });
}

function toggleIsDefaults() {
  document.getElementById("isDefaultsMenu").classList.toggle("hidden");
}

function resetIndSettings() {
  const ind = activeIndMeta.find((x) => x.id === editingIndId);
  if (!ind) return;
  localStorage.removeItem(`arthaview_ind_cfg_${ind.id}`);
  ind.cfg = getIndDefaults(ind);
  openIndSettings(ind.id);
}

function saveDefaultIndSettings() {
  const ind = activeIndMeta.find((x) => x.id === editingIndId);
  if (!ind || !ind.cfg) return;
  ind.cfg = readIndSettingsForm(ind);
  localStorage.setItem(`arthaview_ind_cfg_${ind.id}`, JSON.stringify(ind.cfg));
  document.getElementById("isDefaultsMenu").classList.add("hidden");
}

function applyIndSettings() {
  const ind = activeIndMeta.find((x) => x.id === editingIndId);
  if (!ind || !chart) return;

  ind.cfg = readIndSettingsForm(ind);

  const dashMap = { solid: [1, 0], dashed: [6, 4], dotted: [2, 3] };
  const lineStyles = ind.cfg.lines.map((l) => ({
    color: l.show ? hexToRgba(l.color, l.opacity) : "rgba(0,0,0,0)",
    size: l.size,
    style: l.dash === "solid" ? "solid" : "dashed",
    dashedValue: dashMap[l.dash] || [1, 0],
    smooth: false,
  }));

  ind.visible = isSeriesVisibleForTf(currentTf, ind.cfg.vis);

  const overrideCfg = {
    name: ind.regName,
    visible: ind.visible,
    calcParams: ind.cfg.params,
    styles: {
      lines: lineStyles,
      lastValueMark: { show: ind.cfg.showPriceScale },
      tooltip: { showRule: ind.cfg.showStatusValues ? "always" : "none" },
    },
  };
  if (ind.cfg.precision !== "default") {
    overrideCfg.precision = parseInt(ind.cfg.precision, 10);
  }

  chart.overrideIndicator(overrideCfg, ind.pane || undefined);
  renderChartLegend();
  closeIndSettings();
}

async function applyIndicator(id, pane, engine) {
  const catItem = INDICATORS.find((x) => x.id === id);
  const displayName = catItem ? catItem.name : id;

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
    const createdPane = pane
      ? (chart.createIndicator(engine, true, { id: pane }), pane)
      : chart.createIndicator(engine);
    const actualPane = createdPane || pane;
    const nativeInd = chart.getIndicatorByPaneId ? chart.getIndicatorByPaneId(actualPane, engine) : null;
    const palette = ["#4f46e5", "#0d9488", "#e11d48", "#f59e0b", "#0ea5e9", "#8b5cf6"];
    const nativeLines = nativeInd && nativeInd.figures && nativeInd.figures.length
      ? nativeInd.figures.map((f, idx) => ({
          name: (f.title || f.key || `Line ${idx + 1}`).replace(/:\s*$/, ""),
          color: palette[idx % palette.length],
          size: 1.5,
          show: true,
        }))
      : [{ name: displayName, color: "#4f46e5", size: 2, show: true }];
    const nativeParams = nativeInd && nativeInd.calcParams && nativeInd.calcParams.length
      ? [...nativeInd.calcParams]
      : [];
    upsertActiveIndMeta(id, displayName, engine, actualPane, "", { lines: nativeLines, params: nativeParams });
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
  const isBbma = id === "BBMA";
  const plotKeys = isBbma ? BBMA_FULL_STYLE.lines.map((l) => l.key) : data.lines;

  const linesMeta = isBbma
    ? BBMA_FULL_STYLE.lines.map((l) => ({ ...l }))
    : plotKeys.map((ln, idx) => ({
        key: ln,
        name: ln,
        color: colors[idx % colors.length],
        size: 1.5,
        show: true,
        opacity: 100,
        dash: "solid",
        plotType: "line",
      }));

  // Seed meta & cfg before registering/creating so initial visibility (e.g. Dev1/Dev2 unchecked) applies immediately
  const lastVals = data.rows.length ? data.rows[data.rows.length - 1].values : {};
  const valuesText = plotKeys.slice(0, 6).map((ln, idx) => {
    const c = linesMeta[idx].color;
    const v = lastVals[ln];
    return v != null ? `<span style="color:${c}">${Number(v).toFixed(2)}</span>` : "";
  }).join("");

  upsertActiveIndMeta(id, isBbma ? "BBMA TREND" : displayName, regName, pane || "candle_pane", valuesText, {
    lines: linesMeta,
    params: [14],
  });
  const activeMeta = activeIndMeta.find((x) => x.id === id);
  if (activeMeta && !activeMeta.cfg) {
    activeMeta.cfg = getIndDefaults(activeMeta);
  }

  const figures = plotKeys.map((lineName, idx) => ({
    key: `line_${idx}`,
    title: `${linesMeta[idx].name}: `,
    type: "line",
    styles: () => {
      const meta = activeIndMeta.find((x) => x.regName === regName);
      const cfgLine = meta?.cfg?.lines?.[idx];
      if (cfgLine) {
        const dashMap = { solid: [1, 0], dashed: [6, 4], dotted: [2, 3] };
        return {
          color: cfgLine.show ? hexToRgba(cfgLine.color, cfgLine.opacity) : "rgba(0,0,0,0)",
          size: cfgLine.size,
          style: cfgLine.dash === "solid" ? "solid" : "dashed",
          dashedValue: dashMap[cfgLine.dash] || [1, 0],
        };
      }
      return {
        color: linesMeta[idx].show ? linesMeta[idx].color : "rgba(0,0,0,0)",
        size: linesMeta[idx].size,
      };
    },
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
        plotKeys.forEach((lineName, idx) => {
          point[`line_${idx}`] = vals[lineName] ?? null;
        });
        return point;
      });
    },
    draw: isBbma
      ? ({ ctx, visibleRange, indicator, xAxis, yAxis }) => {
          const meta = activeIndMeta.find((x) => x.regName === regName);
          if (meta && !meta.visible) return false;
          const store = backendIndicatorData[regName];
          const cfg = meta?.cfg;
          const resultList = indicator.result;
          const dataList = chart ? chart.getDataList() : [];

          const fillBand = (topKey, botKey, bgCfg) => {
            if (!bgCfg || !bgCfg.show) return;
            const tIdx = plotKeys.indexOf(topKey);
            const bIdx = plotKeys.indexOf(botKey);
            if (tIdx === -1 || bIdx === -1) return;
            ctx.save();
            ctx.fillStyle = hexToRgba(bgCfg.color, bgCfg.opacity);
            ctx.beginPath();
            let started = false;
            for (let i = visibleRange.from; i < visibleRange.to; i++) {
              const val = resultList[i]?.[`line_${tIdx}`];
              if (val == null) continue;
              const x = xAxis.convertToPixel(i);
              const y = yAxis.convertToPixel(val);
              if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
            }
            for (let i = visibleRange.to - 1; i >= visibleRange.from; i--) {
              const val = resultList[i]?.[`line_${bIdx}`];
              if (val == null) continue;
              ctx.lineTo(xAxis.convertToPixel(i), yAxis.convertToPixel(val));
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          };

          const bgs = cfg?.backgrounds || BBMA_FULL_STYLE.backgrounds;
          const bgByKey = Object.fromEntries(bgs.map((b) => [b.key, b]));
          fillBand("Top_BB", "Low_BB", bgByKey.bg_bb);
          fillBand("MAHI_5", "MAHI_10", bgByKey.bg_mahi);
          fillBand("MALO_5", "MALO_10", bgByKey.bg_malo);

          const fracBg = bgByKey.bg_fractal;
          if (fracBg && fracBg.show && store) {
            ctx.save();
            ctx.fillStyle = hexToRgba(fracBg.color, fracBg.opacity);
            for (let i = visibleRange.from; i < visibleRange.to; i++) {
              const k = dataList[i];
              const vals = k ? store.dataMap.get(k.timestamp) : null;
              if (vals && (vals.Fractal_Up != null || vals.Fractal_Down != null)) {
                const x = xAxis.convertToPixel(i);
                ctx.fillRect(x - 4, 0, 8, ctx.canvas.height);
              }
            }
            ctx.restore();
          }

          // Draw configured BBMA signal shapes & labels
          const sigs = cfg?.signals || BBMA_FULL_STYLE.signals;
          if (store && dataList.length) {
            ctx.save();
            ctx.font = "700 10px 'Plus Jakarta Sans', sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            for (let i = visibleRange.from; i < visibleRange.to; i++) {
              const k = dataList[i];
              const vals = k ? store.dataMap.get(k.timestamp) : null;
              if (!vals) continue;
              const x = xAxis.convertToPixel(i);

              sigs.forEach((sg) => {
                if (!sg.show || vals[sg.key] == null) return;
                const isAbove = sg.location === "above_bar";
                const anchorPrice = isAbove ? k.high : k.low;
                const y = yAxis.convertToPixel(anchorPrice) + (isAbove ? -14 : 14);
                ctx.fillStyle = sg.color;

                if (sg.shape === "triangle_up") {
                  ctx.beginPath();
                  ctx.moveTo(x, y - 5);
                  ctx.lineTo(x - 5, y + 4);
                  ctx.lineTo(x + 5, y + 4);
                  ctx.closePath();
                  ctx.fill();
                } else if (sg.shape === "triangle_down") {
                  ctx.beginPath();
                  ctx.moveTo(x, y + 5);
                  ctx.lineTo(x - 5, y - 4);
                  ctx.lineTo(x + 5, y - 4);
                  ctx.closePath();
                  ctx.fill();
                } else if (sg.shape === "circle") {
                  ctx.beginPath();
                  ctx.arc(x, y, 4, 0, Math.PI * 2);
                  ctx.fill();
                } else {
                  const text = `${sg.short || sg.key} ${sg.key.endsWith("Up") ? "BUY" : "SELL"}`;
                  const w = ctx.measureText(text).width + 10;
                  ctx.fillRect(x - w / 2, y - 8, w, 16);
                  ctx.fillStyle = "#ffffff";
                  ctx.fillText(text, x, y);
                }
              });
            }
            ctx.restore();
          }

          return false;
        }
      : undefined,
  });

  activeBackendIndicators.set(regName, indKey);
  const createdPane = pane
    ? (chart.createIndicator(regName, true, { id: pane }), pane)
    : chart.createIndicator(regName);

  upsertActiveIndMeta(id, isBbma ? "BBMA TREND" : displayName, regName, createdPane || pane, valuesText, {
    lines: linesMeta,
    params: [14],
  });

  if (isBbma) {
    chart.removeOverlay({ groupId: "bbma_tags" });
  }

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
