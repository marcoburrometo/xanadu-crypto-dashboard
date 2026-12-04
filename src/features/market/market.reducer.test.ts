import { describe, expect, it } from 'vitest';
import { createAppStore } from '../../app/store';
import { DEFAULT_SYMBOLS } from '../../services/binance/binance.config';
import { tickerReceived } from './market.actions';
import { selectSymbols, selectTicker } from './market.selectors';

const btc = {
  symbol: 'BTCUSDT',
  price: 100,
  change24h: 1.5,
  volume24h: 200,
  eventTime: 1000,
};

describe('market state', () => {
  it('updates prices immediately, tracks distinct price changes and keeps order', () => {
    const store = createAppStore();
    const symbols = selectSymbols(store.getState());
    expect(symbols.toArray()).toEqual([...DEFAULT_SYMBOLS]);
    expect(selectTicker(store.getState(), btc.symbol)).toBeUndefined();

    store.dispatch(tickerReceived(btc, 1001));
    const first = selectTicker(store.getState(), btc.symbol);
    expect(first?.price).toBe(100);
    expect(first?.previousPrice).toBeNull();
    expect(first?.updateSequence).toBe(0);

    store.dispatch(
      tickerReceived({ ...btc, price: 110, eventTime: 1002 }, 1003),
    );
    const increased = selectTicker(store.getState(), btc.symbol);
    expect(increased?.price).toBe(110);
    expect(increased?.previousPrice).toBe(100);
    expect(increased?.updateSequence).toBe(1);

    store.dispatch(
      tickerReceived({ ...btc, price: 90, eventTime: 1004 }, 1005),
    );
    const decreased = selectTicker(store.getState(), btc.symbol);
    expect(decreased?.previousPrice).toBe(110);
    expect(decreased?.updateSequence).toBe(2);
    expect(selectSymbols(store.getState())).toBe(symbols);
  });

  it('preserves references for identical and unrelated tickers', () => {
    const store = createAppStore();
    store.dispatch(tickerReceived(btc, 1001));
    const firstState = store.getState();
    const firstTicker = selectTicker(firstState, btc.symbol);

    store.dispatch(tickerReceived(btc, 1002));
    expect(store.getState().market).toBe(firstState.market);

    store.dispatch(
      tickerReceived({ ...btc, symbol: 'ETHUSDT', price: 10 }, 1003),
    );
    expect(selectTicker(store.getState(), btc.symbol)).toBe(firstTicker);

    store.dispatch(tickerReceived({ ...btc, volume24h: 300 }, 1004));
    const updated = selectTicker(store.getState(), btc.symbol);
    expect(updated?.volume24h).toBe(300);
    expect(updated?.previousPrice).toBeNull();
    expect(updated?.updateSequence).toBe(0);
  });

  it('ignores a ticker for an unconfigured symbol', () => {
    const store = createAppStore();
    const previous = store.getState().market;
    store.dispatch(tickerReceived({ ...btc, symbol: 'UNKNOWN' }, 1001));
    expect(store.getState().market).toBe(previous);
  });

  it('ignores ticker actions with non-finite numeric values', () => {
    const store = createAppStore();
    const previous = store.getState();

    store.dispatch(tickerReceived({ ...btc, price: Infinity }, 1001));

    expect(store.getState()).toBe(previous);
  });
});
