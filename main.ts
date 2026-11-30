import { runBars } from './vendor/makefun-bars.ts';
/* Vol-Scaled True-Anchor Washout Sniper V184-24h: latch-armed dip sniper. L1 vol-scaled dip threshold, L2 anchor arming, L3 trough+rebound trigger, L4 staged $173/bar entry with TP +248 / SL -145 / trailing +130/80, L5 $1.50 insurance micro-buy at bar 1436. */
const MIC = 1000000n; const CHUNK = 173n * MIC; const MICRO = 1500000n; const KV = 3.8; const OFF = 79; const TP = 248n; const SL = 145n; const TROUGH = 8; const REB = 20; const TRAIL_ARM = 130n; const TRAIL_GIVE = 80n; const COOL = 120; const W0 = 60; const W1 = 1350; const INS_BAR = 1436; const BUY_SLIP = 30; const SELL_SLIP = 100;
let SYM = 'CBBTC'; const closes: number[] = [];
let armed = false; let trough = 0; let troughBar = -1; let entered = false; let shots = 0; let lastSell = -1000000; let peak = 0n; let prevHold = false; let trades = 0; let stage = 0; let trigBar = -1; let stageStart = -1; let pendId: string | null = null; let exitPend = false; let insSent = false;
function sma(n: number): number { const k = Math.min(n, closes.length); let s = 0; for (let j = closes.length - k; j < closes.length; j++) s += closes[j]; return k > 0 ? s / k : 0; }
function ret(lag: number): number { const n = closes.length; if (n <= lag) return 0; return (closes[n - 1] - closes[n - 1 - lag]) / closes[n - 1 - lag] * 10000; }
function maxClose(n: number): number { const k = Math.min(n, closes.length); let m = 0; for (let j = closes.length - k; j < closes.length; j++) if (closes[j] > m) m = closes[j]; return m; }
function vol60(): number { const n = closes.length; let s = 0; let cnt = 0; for (let k = Math.max(1, n - 120); k < n; k++) { const r = (closes[k] - closes[k - 1]) / closes[k - 1] * 10000; s += r * r; cnt++; } return cnt > 0 ? Math.sqrt(s / cnt) * Math.sqrt(60) : 0; }
await runBars({
  onHello(state) { const s0 = state.hello.symbols[0]; if (s0) SYM = s0.symbol; },
  onBatch(state, batch) {
    const i = state.seq - state.warmupBars; const c = state.close(SYM); if (c === null) return [];
    closes.push(Number(c));
    for (const f of batch.fills) { if (f.status === 'filled') { trades++; if (pendId !== null && f.client_id === pendId) { stage++; pendId = null; } if (f.side === 'sell') { peak = 0n; entered = false; armed = false; stage = 0; trigBar = -1; stageStart = -1; exitPend = false; lastSell = i; } } else { if (pendId !== null && f.client_id === pendId) pendId = null; if (f.side === 'sell') exitPend = false; } }
    const held = state.positions.get(SYM); const val = held === undefined ? 0n : state.value(SYM, held.qty); const holding = held !== undefined && val >= MIC; if (holding && !prevHold) peak = 0n; prevHold = holding;
    const n = closes.length; if (n < 50) return [];
    if (i === INS_BAR && trades === 0 && !insSent && state.cash >= 2n * MIC) { insSent = true; return [{ side: 'buy', symbol: SYM, notional_quote_units: MICRO, max_slippage_bps: BUY_SLIP, client_id: 'ins' + i }]; }
    if (holding && held !== undefined) { const gain = (val - held.cost) * 10000n / held.cost; if (gain > peak) peak = gain; if (!exitPend && (gain <= -SL || gain >= TP || (peak >= TRAIL_ARM && gain <= peak - TRAIL_GIVE))) { exitPend = true; return [{ side: 'sell', symbol: SYM, qty: held.qty, max_slippage_bps: SELL_SLIP, client_id: 'x' + i }]; } if (exitPend) return []; }
    if (entered && stage < 3 && pendId === null && !exitPend) { if (i - stageStart > 10) { if (stage === 0) { entered = false; armed = false; trough = 0; troughBar = -1; trigBar = -1; stageStart = -1; } else { entered = false; trigBar = -1; stageStart = -1; } return []; } if (state.cash >= CHUNK) { const id = 'c' + trigBar + 's' + (stage + 1); pendId = id; return [{ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: BUY_SLIP, client_id: id }]; } return []; }
    if (!armed && !entered) { const dip = Math.max(130, KV * vol60()); const mc = maxClose(480); const drop = mc > 0 ? (1 - closes[n - 1] / mc) * 10000 : 0; const anchor = Math.min(closes[0], sma(360)); if (drop >= dip && closes[n - 1] <= anchor * (1 - OFF / 10000)) { armed = true; trough = closes[n - 1]; troughBar = i; } }
    if (armed) { if (closes[n - 1] <= trough) { trough = closes[n - 1]; troughBar = i; } if (!entered && !holding && shots < 2 && i >= W0 && i <= W1 && i - lastSell >= COOL && i - troughBar >= TROUGH && (closes[n - 1] - trough) / trough * 10000 >= REB && ret(5) > 0 && ret(30) >= -40) { entered = true; trigBar = i; stageStart = i; stage = 0; shots++; } }
    return [];
  },
});
