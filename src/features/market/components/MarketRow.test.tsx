// @vitest-environment jsdom
import { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../../../app/store';
import { tickerReceived } from '../market.actions';
import { MarketRow } from './MarketRow';
import styles from './MarketTable.module.scss';

const ticker = {
  symbol: 'BTCUSDT',
  price: 100,
  change24h: 1,
  volume24h: 200,
  eventTime: 1000,
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe('price flash', () => {
  it('restarts on price changes without flashing on mount or unchanged prices', () => {
    const store = createAppStore();
    store.dispatch(tickerReceived(ticker, 1000));
    store.dispatch(tickerReceived({ ...ticker, price: 110 }, 1001));

    act(() => {
      root.render(
        <StrictMode>
          <Provider store={store}>
            <table>
              <tbody>
                <MarketRow symbol="BTCUSDT" />
              </tbody>
            </table>
          </Provider>
        </StrictMode>,
      );
    });

    const cell = () => container.querySelector('td')!;
    const initial = cell();
    expect(initial.classList.contains(styles.priceUp)).toBe(false);
    expect(initial.classList.contains(styles.priceDown)).toBe(false);

    act(() => {
      store.dispatch(
        tickerReceived({ ...ticker, price: 110, volume24h: 300 }, 1002),
      );
    });
    expect(cell()).toBe(initial);

    act(() => {
      store.dispatch(tickerReceived({ ...ticker, price: 120 }, 1003));
    });
    const first = cell();
    expect(first).not.toBe(initial);
    expect(first.classList.contains(styles.priceUp)).toBe(true);

    act(() => {
      store.dispatch(
        tickerReceived({ ...ticker, price: 120, volume24h: 300 }, 1004),
      );
    });
    expect(cell()).toBe(first);

    act(() => {
      store.dispatch(tickerReceived({ ...ticker, price: 130 }, 1005));
    });
    const second = cell();
    expect(second).not.toBe(first);
    expect(first.isConnected).toBe(false);
    expect(second.classList.contains(styles.priceUp)).toBe(true);

    act(() => {
      store.dispatch(tickerReceived({ ...ticker, price: 90 }, 1006));
    });
    const third = cell();
    expect(third).not.toBe(second);
    expect(second.isConnected).toBe(false);
    expect(third.classList.contains(styles.priceDown)).toBe(true);

    act(() => root.unmount());
    expect(third.isConnected).toBe(false);
  });

  it('does not flash when the first price arrives', () => {
    const store = createAppStore();
    act(() => {
      root.render(
        <Provider store={store}>
          <table>
            <tbody>
              <MarketRow symbol="BTCUSDT" />
            </tbody>
          </table>
        </Provider>,
      );
    });

    act(() => {
      store.dispatch(tickerReceived(ticker, 1000));
    });
    const cell = container.querySelector('td')!;
    expect(cell.classList.contains(styles.priceUp)).toBe(false);
    expect(cell.classList.contains(styles.priceDown)).toBe(false);
  });
});

it('shows a waiting state until the first ticker arrives', () => {
  const store = createAppStore();
  act(() => {
    root.render(
      <Provider store={store}>
        <table>
          <tbody>
            <MarketRow symbol="BTCUSDT" />
          </tbody>
        </table>
      </Provider>,
    );
  });

  const waiting = container.querySelectorAll('td');
  expect(Array.from(waiting, (cell) => cell.textContent)).toEqual([
    'Waiting for price',
    'Waiting for 24h change',
    'Waiting for 24h volume',
  ]);
  expect(container.querySelectorAll('td [aria-hidden="true"]')).toHaveLength(3);

  act(() => {
    store.dispatch(tickerReceived(ticker, 1000));
  });

  const cells = container.querySelectorAll('td');
  expect(cells).toHaveLength(3);
  expect(cells[0].textContent).toBe('100.00');
  expect(container.textContent).not.toContain('Waiting for');
});
