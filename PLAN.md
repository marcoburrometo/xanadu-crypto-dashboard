# Real-Time Crypto Dashboard — Implementation Plan

## 1. Objective

Build a responsive, production-minded single-page cryptocurrency market dashboard using Binance public WebSocket streams. Prioritize architecture, rendering performance, connection resilience, interaction quality and engineering discipline over decorative features.

## 2. Assignment requirements

- React 18, Redux, Immutable.js and SCSS Modules are mandatory.
- No UI kits or additional state-management libraries.
- Connect to `wss://stream.binance.com:9443/stream?streams=btcusdt@ticker` and display updates immediately.
- Display Connecting, Connected and Disconnected / Retrying states.
- Flash price cells green on increases and red on decreases for exactly 300 ms.
- Allow users to pin trading pairs, move pinned pairs to the top and persist pins across reloads.
- Provide ProTrader (dark) and CryptoFun (light) brands. Switching must not reconnect the socket, reset Redux state or unnecessarily remount the app.
- Support viewport widths from 360 to 2560 px, mobile-first.
- Deliver repository, setup instructions and screenshots at 375 × 812 and 1440 × 900. Test instructions and architectural notes are appreciated.

## 3. Technical decisions

| Area        | Choice                                              |
| ----------- | --------------------------------------------------- |
| Build       | Vite, TypeScript (strict mode)                      |
| UI          | React 18, semantic HTML                             |
| State       | Redux, React Redux, Immutable.js, custom middleware |
| Styling     | SCSS Modules, semantic CSS custom properties        |
| Transport   | Native WebSocket API                                |
| Persistence | Versioned localStorage preferences                  |
| Tests       | Vitest, React Testing Library, Playwright           |
| Quality     | ESLint, Prettier, GitHub Actions                    |

Use ten USDT pairs: BTC, ETH, SOL, BNB, XRP, ADA, DOGE, AVAX, LINK and DOT. Additional pairs, theme persistence, stale-data feedback and CI are implementation choices beyond the minimum assignment. No backend, authentication, trading functionality or charting library is necessary.

## 4. Architecture

```mermaid
flowchart TD
  A[Binance combined stream] --> B[WebSocket service]
  B --> C[Redux middleware]
  C --> D[Redux store]
  D --> E[Market selectors and rows]
  D --> F[Connection indicator]
  D --> G[Theme and preferences]
  G --> H[CSS tokens and localStorage]
```

The WebSocket service is independent of React. Create the store and start the connection once at application bootstrap, outside component rendering. Provide an explicit disposal mechanism for tests and development hot reload. Do not store sockets, timers or animation objects in Redux.

```text
src/
  app/
    App.tsx
    store.ts
    bootstrap.ts
  features/
    market/
      components/MarketTable/
      components/MarketRow/
      components/PriceCell/
      market.reducer.ts
      market.actions.ts
      market.selectors.ts
      market.types.ts
    connection/
      ConnectionStatus/
      connection.reducer.ts
      websocket.middleware.ts
    preferences/
      preferences.reducer.ts
      preferences.selectors.ts
      persistence.middleware.ts
  services/
    binance/
      BinanceWebSocket.ts
      binance.parser.ts
      binance.types.ts
    storage/preferences.storage.ts
  components/
    Header/
    Button/
    Icon/
    ThemeSwitcher/
  hooks/usePriceFlash.ts
  styles/
    themes/_protrader.scss
    themes/_cryptofun.scss
    _tokens.scss
    global.scss
  test/fixtures/
  test/mocks/
e2e/
docs/screenshots/
.github/workflows/
```

### State model

Use typed Immutable.js Records and collections for the slice state, with a typed root object composed by Redux.

- Market: `Map<Symbol, TickerRecord>`, stable `List<Symbol>`; ticker includes price, previous price, 24h change, volume, event time and update sequence.
- Connection: status, retry count, last message timestamp (only subscribe where needed).
- Preferences: `Set<Symbol>` for pinned pairs and selected brand.

Keep ordering derived rather than duplicated. Use stable partitioning of the configured symbol list: pinned first, preserving original order within each group. Preserve references to unchanged ticker records. Avoid `toJS()` in selectors and render paths. Use stable primitive or reference-equality selector results.

### Connection lifecycle

- One combined WebSocket connection for all configured pairs.
- Validate and normalize incoming combined-stream envelopes; parse numeric strings and reject non-finite values or unexpected symbols.
- Handle open, close, error, offline/online, connection timeout and stale stream detection.
- Exponential retry backoff with jitter and a 30-second cap; prevent duplicate scheduled reconnects and ignore stale socket callbacks.
- Reset retry policy on successful connection; close intentionally without retry on disposal.
- Preserve last known prices on disconnect and visibly identify stale data.
- Inject socket factory, timing and randomness dependencies where useful for deterministic tests.

### Rendering and animation

The table subscribes only to the ordered symbol list. Each memoized row subscribes to its own ticker and pin state; the price cell receives only the required fields. Theme changes should not alter row keys or store identity. Dispatch valid ticker updates immediately; avoid arbitrary throttling.

Use a dedicated `usePriceFlash` hook and Web Animations API. On each changed price, cancel the previous animation and start a fresh 300 ms flash. No flash on initial value or unchanged prices. Cancel on unmount. Use a static directional cue or reduced-motion alternative when requested by the OS. Browser scheduling may affect actual painted frames; configure the animation duration to exactly 300 ms and verify the configured timing.

### Theme engine

Use `data-theme` on the document root and semantic CSS tokens for background, surface, text, muted text, accent, borders, positive/negative feedback, spacing and radius. SCSS Modules consume tokens without brand-specific component logic. Apply the saved brand at bootstrap and update the attribute without remounting. Both brands must meet contrast and focus requirements.

### Persistence

Read and validate a versioned preferences payload before store creation. Persist only pins and theme after relevant Redux actions; catch unavailable storage and malformed payloads. Market data and connection state remain ephemeral.

## 5. UI specification

- Header: brand identity, connection status, theme switcher.
- Market list: asset symbol/name, current USDT price, 24h change, optional 24h volume and pin button.
- Empty/loading state until first valid tick; retained prices and stale-data notice while disconnected.
- Mobile: compact fluid layout; desktop: expanded market table. No viewport overflow at 360 px.
- Keyboard-accessible controls, visible focus, accessible names and `aria-pressed` for pins. Announce connection transitions politely, not every price update. Use text/signs in addition to color.
- Optional enhancements only after core acceptance criteria pass: search, sorting, overview cards or deployment.

## 6. Implementation backlog

Each numbered item is a proposed GitHub issue. Complete dependencies first; open focused pull requests and include tests with the implementation.

### Milestone 1 — Foundation

- [x] **01 — Initialize project** (no dependencies). Scaffold React 18 + Vite + strict TypeScript; install Sass, linting and formatting. Acceptance: clean install, dev server, typecheck and production build pass; no forbidden dependencies.
- [x] **02 — Redux and Immutable.js setup** (01). Define store factory, typed hooks, action types and three slice boundaries. Acceptance: immutable initial state; independent store instances for tests; no Redux Toolkit/Immer required.
- [ ] **03 — Testing and CI** (01; deferred). Configure Vitest, RTL, Playwright and CI. Acceptance: documented test commands; CI checks lint, typecheck, unit tests and build; browser tests use deterministic fixtures.

### Milestone 2 — Real-time engine

- [x] **04 — Binance WebSocket service** (01). Implement configurable combined-stream URL, socket factory and payload parser. Acceptance: valid ticks normalized; malformed payloads ignored; socket transport independently testable.
- [x] **05 — Connection resilience** (04). Implement reconnect policy, timeout, offline/online recovery and cleanup. Acceptance verified: one active socket and retry timer; jittered exponential backoff capped at 30 seconds; timeouts and socket failures retry; offline pauses retries until online; stale callbacks are ignored; disposal clears timers and never reconnects.
- [x] **06 — Redux WebSocket middleware** (02, 05). Translate lifecycle events and valid ticks into actions. Acceptance verified: bootstrap starts the socket once; actions update the appropriate slices; lifecycle independent of theme and React renders; retry status/count and successful recovery are reflected in Redux.
- [x] **07 — Normalized market state** (02, 04). Implement typed ticker Records and granular selectors. Acceptance: new prices reflected immediately; unchanged records retain identity; previous price and direction correct; stable symbol ordering.

### Milestone 3 — User interface

- [ ] **08 — Responsive dashboard shell** (01). Build semantic header, main content and fluid layout. Acceptance: usable between 360 and 2560 px; no horizontal page overflow; loading and empty states.
- [ ] **09 — Optimized market table** (07, 08). Build memoized rows, price/change cells and formatting helpers. Acceptance: isolated ticker update does not rerender unrelated rows or reorder symbols; missing values shown clearly.
- [ ] **10 — Price flash engine** (09). Implement cancellable 300 ms green/red animations. Acceptance: correct direction; initial/unchanged values do not flash; rapid consecutive updates restart cleanly; cleanup and reduced motion supported.
- [ ] **11 — Connection indicator** (06, 08). Display required connection states and stale-data feedback. Acceptance: correct transitions during connect, failure and retry; readable without color alone; last prices retained.
- [ ] **12 — Asset pinning** (02, 09). Add toggle actions, stable derived ordering and persistence. Acceptance: pinned assets move to top; unpin restores baseline order; survives reload; invalid storage handled; keyboard accessible.
- [ ] **13 — Multi-brand engine** (08, 12). Add ProTrader and CryptoFun tokens and switcher. Acceptance: visually distinct brands; no reconnect, Redux reset or unnecessary remount; preference survives reload; focus and contrast verified.

### Milestone 4 — Quality assurance

- [ ] **14 — Unit/integration coverage** (04–13). Cover parser, reducers, selectors, middleware, retry policy, persistence and animations. Acceptance: deterministic tests without live network; invalid input and cleanup cases included.
- [ ] **15 — End-to-end flows** (13, 14). Mock WebSocket in browser and verify prices, pin reload, theme switch and recovery. Acceptance: no additional socket on theme toggle; state retained; core flows pass consistently.
- [ ] **16 — Performance audit** (09, 10, 13). Profile single-symbol updates and simulated high-frequency bursts. Acceptance: report actual render counts and measurement setup; fix unnecessary unrelated renders; no fabricated benchmark results.
- [ ] **17 — Accessibility and responsiveness audit** (13). Verify 360, 375, 768, 1440 and 2560 px; keyboard, contrast and reduced motion. Acceptance: no critical accessibility issues, clipping or inaccessible controls.

### Milestone 5 — Delivery

- [ ] **18 — Technical documentation** (14–17). Explain setup, testing, architecture, tradeoffs, limitations and performance results. Acceptance: new developer can reproduce the build and tests from README alone.
- [ ] **19 — Required screenshots** (17). Capture 375 × 812 and 1440 × 900; preferably both brands. Acceptance: exact viewport dimensions, meaningful populated data, no clipping; label fixture data if used.
- [ ] **20 — Final review and optional deployment** (18, 19). Review requirement matrix, lint, typecheck, tests and build. Acceptance: clean checkout passes; screenshots committed; optional demo URL verified if deployed.

## 7. Test matrix

| Scenario                                             | Level                  |
| ---------------------------------------------------- | ---------------------- |
| Valid/malformed Binance payload                      | Unit                   |
| Immutable updates and reference preservation         | Unit                   |
| Stable pinned ordering                               | Unit                   |
| Storage round trip and corrupted data                | Unit                   |
| Backoff, timeout and intentional disposal            | Unit / integration     |
| Duplicate sockets and stale callbacks                | Integration            |
| Initial, unchanged, increasing and decreasing prices | Integration            |
| 300 ms animation and rapid direction changes         | Integration / browser  |
| Pin/unpin and reload                                 | E2E                    |
| Theme change without reconnect or reset              | E2E                    |
| Disconnect/reconnect with retained data              | E2E                    |
| Keyboard controls and responsive layout              | E2E                    |
| Unrelated row render isolation                       | Integration / profiler |

Use injected timers, deterministic random values and mocked WebSocket transport. Keep a manual live Binance smoke test separate from CI.

## 8. Tradeoffs and limitations

- Redux without Toolkit makes Immutable.js integration explicit, at the cost of more boilerplate.
- A single combined stream reduces connection overhead but shares one failure domain.
- Granular subscriptions improve isolation without introducing virtualization for ten rows.
- CSS tokens offer brand extensibility without duplicating React components.
- Local storage is device-specific and may be unavailable; graceful fallback is required.
- Public Binance availability can depend on network and regional restrictions; document observed limitations rather than silently presenting mock data as live.
- Browser animation timing and background-tab scheduling are not hard real-time guarantees.

## 9. Delivery checklist

- [ ] Repository and lockfile committed.
- [ ] README in English with install, run, test and build instructions.
- [ ] Required screenshot dimensions verified.
- [ ] Both brands implemented and verified.
- [ ] All mandatory requirements mapped to acceptance tests or manual checks.
- [ ] CI green and no prohibited libraries.
- [ ] Measured performance results and known limitations documented.
- [ ] Optional demo deployment verified if included.

Estimated implementation effort: approximately 14–19 hours, depending on testing depth and polish. This is a planning estimate, not a delivery commitment.

## 10. Copilot execution guidance

Implement one backlog issue at a time in dependency order. Read this plan and existing code before making changes. Preserve React 18 and all mandatory constraints. Prefer small typed modules, pure reducers, deterministic tests and accessible native controls. Do not add dependencies or scope without a clear justification. Run relevant checks and report failures or unresolved tradeoffs. Do not mark an issue complete until its acceptance criteria are verified. Update README and architectural notes as the implementation evolves.
