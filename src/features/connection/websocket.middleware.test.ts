import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../../app/store';
import type { SocketTransport } from '../../services/binance/BinanceWebSocket';
import { brandSelected } from '../preferences/preferences.reducer';
import { startConnection, stopConnection } from './connection.actions';

function createSocket(): SocketTransport {
  return {
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    close: vi.fn(),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('WebSocket middleware', () => {
  it('connects once, updates state and does not reconnect on a brand change', () => {
    const socket = createSocket();
    const factory = vi.fn(() => socket);
    const store = createAppStore(factory);
    vi.spyOn(Date, 'now').mockReturnValue(2000);

    expect(store.getState().connection.status).toBe('disconnected');
    store.dispatch(startConnection());
    store.dispatch(startConnection());
    expect(factory).toHaveBeenCalledOnce();
    expect(store.getState().connection.status).toBe('connecting');

    socket.onopen?.(new Event('open'));
    expect(store.getState().connection.status).toBe('connected');
    socket.onmessage?.(
      new MessageEvent('message', {
        data: JSON.stringify({
          stream: 'btcusdt@ticker',
          data: {
            e: '24hrTicker',
            E: 1000,
            s: 'BTCUSDT',
            c: '100',
            P: '1.5',
            q: '200',
          },
        }),
      }),
    );
    const ticker = store.getState().market.tickers.get('BTCUSDT');
    expect(ticker?.price).toBe(100);
    expect(store.getState().connection.lastMessageAt).toBe(2000);

    store.dispatch(brandSelected('cryptofun'));
    expect(factory).toHaveBeenCalledOnce();
    expect(store.getState().market.tickers.get('BTCUSDT')).toBe(ticker);

    store.dispatch(stopConnection());
    expect(socket.close).toHaveBeenCalledOnce();
    expect(store.getState().connection.status).toBe('disconnected');
    expect(store.getState().market.tickers.get('BTCUSDT')).toBe(ticker);
  });

  it('reports an error and does not retry after an unexpected close', () => {
    const socket = createSocket();
    const factory = vi.fn(() => socket);
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = createAppStore(factory);
    store.dispatch(startConnection());
    socket.onopen?.(new Event('open'));

    socket.onerror?.(new Event('error'));
    expect(logError).toHaveBeenCalledOnce();
    expect(store.getState().connection.status).toBe('disconnected');

    socket.onclose?.(new Event('close') as CloseEvent);
    expect(store.getState().connection.status).toBe('disconnected');
    expect(factory).toHaveBeenCalledOnce();
  });

  it('reports synchronous connection failures without crashing bootstrap', () => {
    const error = new Error('Socket unavailable');
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const store = createAppStore(() => {
      throw error;
    });

    expect(() => store.dispatch(startConnection())).not.toThrow();
    expect(store.getState().connection.status).toBe('disconnected');
    expect(logError).toHaveBeenCalledWith(
      'Unable to start Binance WebSocket',
      error,
    );
  });

  it('owns independent socket connections for independent stores', () => {
    const first = createSocket();
    const second = createSocket();
    const factory = vi
      .fn()
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);
    const firstStore = createAppStore(factory);
    const secondStore = createAppStore(factory);

    firstStore.dispatch(startConnection());
    secondStore.dispatch(startConnection());
    firstStore.dispatch(stopConnection());

    expect(first.close).toHaveBeenCalledOnce();
    expect(second.close).not.toHaveBeenCalled();
    expect(secondStore.getState().connection.status).toBe('connecting');
    secondStore.dispatch(stopConnection());
  });
});
