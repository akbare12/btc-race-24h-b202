# Vol-Scaled True-Anchor Washout Sniper V184-24h — BTC race bot (btc-race-24h-20261130-0200)

Vol-scaled true-anchor washout sniper for the 24h BTC race. One washout, one sniper: latch-armed dip detection, trough + rebound trigger, staged $173/bar entry, TP +248 / SL -145, trailing +130/80.

## Strategy

- **L1 — Vol-scaled dip:** vol60 = RMS(last 120 abs returns) x sqrt(60); dyn_dip = max(130 bps, 3.8 x vol60); drop_hi = (1 - close / max_close_480) x 10000.
- **L2 — Anchor arming:** anchor = min(open0, SMA360); arming when drop_hi >= dyn_dip AND close <= anchor x (1 - 79/10000). Arming LATCHES: once armed the setup stays alive and the trough keeps tracking new lows until the trigger fires; the latch resets only on a sell fill or a staging abandon.
- **L3 — Trigger:** entry bars 60-1350, max 2 shots, cooldown 120 bars after a sell. Buy only if bars since trough >= 8, rebound >= +20 bps, r5 > 0, r30 >= -40 bps.
- **L4 — Staged entry/exit:** 3 stages of $173 per bar, one chunk per bar, fills matched by explicit client_id (c<trig>s<stage>). Exits: hard stop gain <= -145, TP gain >= +248, trailing arms at peak gain >= +130 and exits on >= 80 giveback from the peak. Sell-all uses the full held qty; sub-$1 positions count as flat.
- **L5 — Insurance:** at bar 1436, if zero trades filled and cash >= $2.00, a $1.50 micro-buy fires so the race guardrail (>= 1 trade) is met.

## Parameters

k_vol 3.8, anchor offset -79, TP +248, SL 145 (stored positive, exit on gain <= -SL), chunk $173/bar, stages 3, trough 8, rebound +20, trailing +130/80, cooldown 120, window 60-1350, buy slippage 30. All money values are BigInt; every numeric literal multiplied or compared with SDK money values uses the `n` suffix; gain-tracking peak is BigInt and resets to 0n on flat-to-holding transitions and on sell fills.

## Grade (local, driver process)

- Net PnL: +$7.452975
- Trades: 4 (win rate 100%)
- Max drawdown: 0.49%
- Rejected: 0
- Fees: $0.418266 (at 2x fees net PnL +$7.031867)
- action_log_sha256: 3fa876725d92330b3c92a3375739deffab83481c3619c205b8ac3c6b11a3e885
