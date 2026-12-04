// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { expect, it, vi } from 'vitest';
import App from '../App';
import {
  startConnection,
  stopConnection,
} from '../features/connection/connection.actions';
import { tickerReceived } from '../features/market/market.actions';
import { pinToggled } from '../features/preferences/preferences.reducer';
import { createAppStore } from './store';
import { syncTheme } from './theme';

it('switches brands without reconnecting, resetting state or remounting', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const previousTheme = document.documentElement.getAttribute('data-theme');
  const socket = {
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    close: vi.fn(),
  };
  const factory = vi.fn(() => socket);
  const store = createAppStore(factory);
  const stopThemeSync = syncTheme(store, document.documentElement);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  store.dispatch(startConnection());
  store.dispatch(pinToggled('BTCUSDT'));
  store.dispatch(
    tickerReceived(
      {
        symbol: 'BTCUSDT',
        price: 100,
        change24h: 2,
        volume24h: 10,
        eventTime: 123,
      },
      456,
    ),
  );
  const market = store.getState().market;
  const connection = store.getState().connection;
  act(() => {
    root.render(
      <Provider store={store}>
        <App />
      </Provider>,
    );
  });

  const table = container.querySelector('table');
  const pin = container.querySelector('button[aria-label="Pin BTC/USDT"]');
  const switcher = container.querySelector<HTMLButtonElement>(
    'button[role="switch"]',
  )!;
  expect(document.documentElement.dataset.theme).toBe('protrader');
  expect(switcher.getAttribute('aria-checked')).toBe('false');
  switcher.focus();

  act(() => {
    switcher.click();
  });
  expect(document.documentElement.dataset.theme).toBe('cryptofun');
  expect(switcher.getAttribute('aria-checked')).toBe('true');
  expect(store.getState().market).toBe(market);
  expect(store.getState().connection).toBe(connection);
  expect(store.getState().preferences.pinnedSymbols.has('BTCUSDT')).toBe(true);
  expect(factory).toHaveBeenCalledOnce();
  expect(socket.close).not.toHaveBeenCalled();
  expect(container.querySelector('table')).toBe(table);
  expect(container.querySelector('button[aria-label="Pin BTC/USDT"]')).toBe(
    pin,
  );
  expect(container.querySelector('button[role="switch"]')).toBe(switcher);
  expect(document.activeElement).toBe(switcher);

  act(() => switcher.click());
  expect(document.documentElement.dataset.theme).toBe('protrader');
  expect(switcher.getAttribute('aria-checked')).toBe('false');
  expect(factory).toHaveBeenCalledOnce();

  act(() => root.unmount());
  container.remove();
  stopThemeSync();
  store.dispatch(stopConnection());
  if (previousTheme === null)
    document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', previousTheme);
  vi.unstubAllGlobals();
});
