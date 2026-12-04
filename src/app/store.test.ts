import { isList, isMap, isRecord, isSet } from 'immutable';
import { describe, expect, it } from 'vitest';
import { brandSelected } from '../features/preferences/preferences.reducer';
import { createAppStore } from './store';

describe('app store', () => {
  it('initializes each slice with immutable state and collections', () => {
    const state = createAppStore().getState();

    expect(isRecord(state.market)).toBe(true);
    expect(isMap(state.market.tickers)).toBe(true);
    expect(isList(state.market.symbols)).toBe(true);
    expect(isRecord(state.connection)).toBe(true);
    expect(isRecord(state.preferences)).toBe(true);
    expect(isSet(state.preferences.pinnedSymbols)).toBe(true);
  });

  it('updates one store without mutating its previous state or another store', () => {
    const first = createAppStore();
    const second = createAppStore();
    const previous = first.getState();

    first.dispatch(brandSelected('cryptofun'));

    expect(first.getState().preferences.brand).toBe('cryptofun');
    expect(previous.preferences.brand).toBe('protrader');
    expect(second.getState().preferences.brand).toBe('protrader');
    expect(first.getState().market).toBe(previous.market);
    expect(first.getState().connection).toBe(previous.connection);
  });

  it('ignores malformed brand actions', () => {
    const store = createAppStore();
    const previous = store.getState();

    // @ts-expect-error Malformed actions can still arrive from untyped code.
    store.dispatch({ type: 'preferences/brandSelected', payload: 'invalid' });

    expect(store.getState()).toBe(previous);
  });

  it.each([
    {},
    { ticker: { symbol: 'BTCUSDT' }, receivedAt: 1000 },
    {
      ticker: {
        symbol: 'BTCUSDT',
        price: 100,
        change24h: 1,
        priceChange24h: 'invalid',
        volume24h: 200,
        eventTime: 1000,
      },
      receivedAt: 1000,
    },
  ])('ignores malformed ticker actions: %s', (payload) => {
    const store = createAppStore();
    const previous = store.getState();

    // @ts-expect-error A ticker action requires a complete ticker and timestamp.
    store.dispatch({ type: 'market/tickerReceived', payload });

    expect(store.getState()).toBe(previous);
  });
});
