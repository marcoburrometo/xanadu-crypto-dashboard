# Xanadu Crypto Dashboard

## Requirements

Node.js 22.12 or later within 22.x, 24.x, or 26+ and npm. Node.js 23 and 25
are not supported by the test runner.

## Getting started

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Run `npm run format` to format the project. The app uses a Redux store with
Immutable.js slice state; each call to `createAppStore` creates an independent
store. The store dispatch and middleware use the app's action union, while
reducers accept unknown Redux actions. Ticker action payloads and Binance
messages are validated with Zod. The live dashboard and broader test coverage
will be added in later steps.

The Binance service parses combined-stream ticker messages and exposes an
injectable WebSocket transport. The Redux middleware starts it once at
bootstrap, updates connection and market state, and disposes it on development
hot reload. It times out stalled handshakes and retries closed or failed
connections with capped exponential backoff and jitter. Retries pause while
offline and resume when the browser reports an online connection. Last prices
remain visible while the connection recovers. The interface distinguishes
browser-reported offline status from a failed Binance connection; browser
network status alone does not guarantee Binance is reachable.

The stream URL and payload parsing follow Binance's
[individual symbol ticker stream documentation](https://developers.binance.com/en/docs/catalog/core-trading-spot-trading/api/ws-streams/~#ticker).
The parser reads the last price (`c`), 24-hour price change (`p`), percentage
change (`P`), and quote-asset volume (`q`) from the combined stream. These
statistics use a rolling 24-hour window, not a calendar day.
The default endpoint, symbols, and connection timing are defined in
`src/services/binance/binance.config.ts`.

On Safari for macOS, offline detection may not work when Wi-Fi is disabled:
`navigator.onLine` can remain `true`, so the app shows "Retrying" instead of
"Offline" and continues attempting to reconnect.

The market state keeps symbols in their configured order. For each ticker,
`previousPrice` is the previous distinct price and `updateSequence` advances
only when the price changes. Starred pairs appear first and are saved in
browser local storage; each group retains the configured order. If storage is
unavailable, pins remain available for the current session and an error is
logged.

Shared semantic color, typography, spacing and radius tokens live in
`src/styles/_tokens.scss`; components consume them as CSS custom properties.
The shared responsive breakpoint is in `src/styles/_breakpoints.scss`. Theme
colors live in `src/styles/themes/`: ProTrader is dark and CryptoFun is light.
The selected brand is saved alongside pinned pairs and applied without
restarting the connection.

The current interface is a preliminary market preview: it shows connection
status and received prices, changes, and volumes. Price cells flash for 300 ms
when their value changes; reduced-motion users see a static color cue for the
same duration. The full dashboard and its remaining interactions are still to
come.



## What I mostly used AI for:
- Building the initial plan with requirements and expected behavior/results
- Improving type handling on the redux store and actions
- Improve the strenght of the middleware and transform logic (zod was my decision but I made AI create types given the ws response schema/response structure from docs)
- Creating a SCSS design system with shared tokens and responsive breakpoints (I started manually and then guided the AI to complete it)
- Improve styling and layout (using `impeccable` skill)
- Improve aria attributes and accessibility (still, `impeccable` here does a great job)
- Defining and writing unit/e2e tests :)

## What I did not use AI for:
- Implementing the core Redux store and middleware logic
- Implementing the WebSocket transport and its integration with the Redux middleware
- Main components logic and features
