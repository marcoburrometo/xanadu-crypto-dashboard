import { describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../../app/store';
import { tickerReceived } from '../market/market.actions';
import { createSelectOrderedSymbols } from '../market/market.selectors';
import { brandSelected, pinToggled } from './preferences.reducer';

function createStorage(initial: string | null = null) {
  let value = initial;
  return {
    getItem: vi.fn(() => value),
    setItem: vi.fn((_key: string, nextValue: string) => {
      value = nextValue;
    }),
  };
}

describe('pinned pairs', () => {
  it('keeps configured order within each group and restores pins on reload', () => {
    const storage = createStorage();
    const store = createAppStore(undefined, storage);
    const selectOrderedSymbols = createSelectOrderedSymbols();

    store.dispatch(pinToggled('SOLUSDT'));
    store.dispatch(pinToggled('ETHUSDT'));
    const ordered = selectOrderedSymbols(store.getState());
    expect(ordered.toArray().slice(0, 4)).toEqual([
      'ETHUSDT',
      'SOLUSDT',
      'BTCUSDT',
      'BNBUSDT',
    ]);

    store.dispatch(
      tickerReceived(
        {
          symbol: 'BTCUSDT',
          price: 100,
          change24h: 1,
          volume24h: 100,
          eventTime: 1,
        },
        1,
      ),
    );
    store.dispatch(brandSelected('cryptofun'));
    expect(selectOrderedSymbols(store.getState())).toBe(ordered);
    expect(storage.setItem).toHaveBeenCalledTimes(3);

    const reloaded = createAppStore(undefined, storage);
    expect(reloaded.getState().preferences.brand).toBe('cryptofun');
    expect(selectOrderedSymbols(reloaded.getState()).toArray()).toEqual(
      ordered.toArray(),
    );
    reloaded.dispatch(pinToggled('ETHUSDT'));
    expect(
      selectOrderedSymbols(reloaded.getState()).toArray().slice(0, 3),
    ).toEqual(['SOLUSDT', 'BTCUSDT', 'ETHUSDT']);
  });

  it.each(['not json', '{"version":2,"pinnedSymbols":["BTCUSDT"]}'])(
    'reports invalid saved preferences and starts without pins',
    (value) => {
      const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const store = createAppStore(undefined, createStorage(value));
      expect(store.getState().preferences.pinnedSymbols.isEmpty()).toBe(true);
      expect(logError).toHaveBeenCalledOnce();
      logError.mockRestore();
    },
  );

  it('retains configured pins when saved data contains unknown symbols', () => {
    const logWarning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const storage = createStorage(
      JSON.stringify({ version: 1, pinnedSymbols: ['BTCUSDT', 'UNKNOWN'] }),
    );
    const store = createAppStore(undefined, storage);
    expect(store.getState().preferences.pinnedSymbols.toArray()).toEqual([
      'BTCUSDT',
    ]);
    expect(logWarning).toHaveBeenCalledOnce();
    logWarning.mockRestore();
  });

  it('keeps existing pins when an older saved preference has no brand', () => {
    const storage = createStorage(
      JSON.stringify({ version: 1, pinnedSymbols: ['BTCUSDT'] }),
    );
    const store = createAppStore(undefined, storage);
    expect(store.getState().preferences.pinnedSymbols.has('BTCUSDT')).toBe(
      true,
    );
    expect(store.getState().preferences.brand).toBe('protrader');
  });

  it('preserves pins and reports an invalid saved brand', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const storage = createStorage(
      JSON.stringify({
        version: 1,
        pinnedSymbols: ['BTCUSDT'],
        brand: 'unknown',
      }),
    );
    const store = createAppStore(undefined, storage);
    expect(store.getState().preferences.pinnedSymbols.has('BTCUSDT')).toBe(
      true,
    );
    expect(store.getState().preferences.brand).toBe('protrader');
    expect(logError).toHaveBeenCalledOnce();
    logError.mockRestore();
  });

  it('reports storage failures while keeping pins in memory', () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const storage = {
      getItem: vi.fn(() => {
        throw new Error('Storage unavailable');
      }),
      setItem: vi.fn(() => {
        throw new Error('Storage unavailable');
      }),
    };
    const store = createAppStore(undefined, storage);
    store.dispatch(pinToggled('BTCUSDT'));
    expect(store.getState().preferences.pinnedSymbols.has('BTCUSDT')).toBe(
      true,
    );
    expect(logError).toHaveBeenCalledTimes(2);
    logError.mockRestore();
  });
});
