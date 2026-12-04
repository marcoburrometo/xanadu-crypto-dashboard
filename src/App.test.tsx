import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import App from './App';
import { createAppStore } from './app/store';
import { connectionStatusChanged } from './features/connection/connection.actions';
import { tickerReceived } from './features/market/market.actions';

describe('market preview', () => {
  it('shows connection status and received market data', () => {
    const store = createAppStore();
    store.dispatch(connectionStatusChanged('connected'));
    store.dispatch(
      tickerReceived(
        {
          symbol: 'BTCUSDT',
          price: 48250.5,
          change24h: -1.25,
          volume24h: 300000,
          eventTime: 123,
        },
        456,
      ),
    );

    const html = renderToStaticMarkup(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    expect(html).toContain('Connected');
    expect(html).toContain('48,250.50');
    expect(html).toContain('-1.25%');
    expect(html).toContain('300,000.00');
    expect(html).toContain('ETH');
  });

  it('warns when disconnected instead of presenting prices as live', () => {
    const store = createAppStore();
    const html = renderToStaticMarkup(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    expect(html).toContain('Disconnected');
    expect(html).toContain('Prices may be out of date');
  });

  it('explains that prices may be stale while reconnecting', () => {
    const store = createAppStore();
    store.dispatch(connectionStatusChanged('retrying', 2));
    const html = renderToStaticMarkup(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    expect(html).toContain('Retrying');
    expect(html).toContain('Reconnecting automatically');
  });

  it('explains why reconnection is paused while offline', () => {
    const store = createAppStore();
    store.dispatch(connectionStatusChanged('offline', 0));
    const html = renderToStaticMarkup(
      <Provider store={store}>
        <App />
      </Provider>,
    );

    expect(html).toContain('Offline');
    expect(html).toContain('Your device appears offline');
    expect(html).toContain('reconnection');
  });
});
