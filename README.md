# Xanadu Crypto Dashboard
Responsive crypto dashboard for tracking Binance market data in real-time.

## Getting started

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Checks and tests

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

For end-to-end tests, install Playwright's Chromium browser once and run:

```sh
npx playwright install chromium
npm run test:e2e
```

The end-to-end tests start a local Vite server and simulate Binance WebSocket
messages, so they do not depend on live market data.
GitHub Actions runs these checks and end-to-end tests on pushes and pull requests.

## Project structure
- `src/features/market`: Contains the main market components, including `MarketRow` and related logic.
- `src/services/binance`: Handles the Binance WebSocket connection and message parsing.
- `src/store`: Redux store setup, slices, and middleware.
- `src/styles`: SCSS design system, shared tokens, and themes.
- `src/tests`: Unit and e2e tests.
- `README.md`: Project documentation and setup instructions.

##  Binance Integration
- The `src/services/binance` module manages the WebSocket connection to Binance and parses incoming messages to update the Redux store with real-time market data.
- `parseBinanceTicker` uses the Zod schema to validate and transform incoming Binance ticker messages into a structured format suitable for updating the Redux store.

## Store
- The `src/store` module contains the Redux store setup, including slices and middleware for handling real-time market data updates.
- The store integrates with the Binance WebSocket service to receive and process ticker messages. Ideally, a different service might be used for other data sources, keeping the store decoupled from specific implementations.
- Middleware is used to transform and validate incoming messages before updating the store, ensuring data consistency and type safety.

## Performance considerations
- State management is optimized to handle frequent real-time updates from the Binance WebSocket without causing unnecessary re-renders. using memoization techniques and selective updates to minimize component re-renders.
- I preferred using css for breakpoints and the flashing animations, not using JavaScript for these purposes.

## Future improvements
- Implement additional data sources.
- Improve UI/UX, adding the possibility to expand market rows for more detailed information/charts/insights, using what binance provides.

## Screenshots
![Mobile view](screenshots/mobile.png)
![Desktop view](screenshots/desktop.png)


## What I mostly used AI for:
- Building the initial plan with requirements and expected behavior/results
- Improving type handling on the redux store and actions
- Improve the strenght of the middleware and transform logic (zod was my decision but I made AI create types given the ws response schema/response structure from docs)
- Creating a SCSS design system with shared tokens and responsive breakpoints (I started manually and then guided the AI to complete it)
- Improve styling and layout (using `impeccable` skill)
- Improve aria attributes and accessibility (still, `impeccable` here does a great job)
- Defining and writing unit/e2e tests 🙃

## What I did not use AI for:
- Implementing the core Redux store and middleware logic
- Implementing the WebSocket transport and its integration with the Redux middleware
- Main components logic and features
