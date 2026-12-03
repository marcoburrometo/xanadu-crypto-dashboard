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
store. The live dashboard and broader test coverage will be added in later steps.

The Binance service parses combined-stream ticker messages and exposes an
injectable WebSocket transport. It is not connected to the app yet; automatic
reconnection and Redux integration are planned in subsequent steps.

The market state keeps symbols in their configured order. For each ticker,
`previousPrice` is the previous distinct price and `updateSequence` advances
only when the price changes.
