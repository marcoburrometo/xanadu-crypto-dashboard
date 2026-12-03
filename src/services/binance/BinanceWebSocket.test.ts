import { describe, expect, it, vi } from 'vitest';
import {
  BinanceWebSocket,
  createCombinedStreamUrl,
  type SocketTransport,
} from './BinanceWebSocket';
import { DEFAULT_SYMBOLS } from './binance.types';

function createSocket(): SocketTransport {
  return {
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    close: vi.fn(),
  };
}

describe('createCombinedStreamUrl', () => {
  it('builds the required single-stream URL and the configured combined URL', () => {
    expect(createCombinedStreamUrl(['BTCUSDT'])).toBe(
      'wss://stream.binance.com:9443/stream?streams=btcusdt@ticker',
    );
    expect(
      createCombinedStreamUrl(['BTCUSDT', 'ETHUSDT'], 'ws://localhost/stream'),
    ).toBe('ws://localhost/stream?streams=btcusdt@ticker/ethusdt@ticker');
    expect(
      createCombinedStreamUrl(DEFAULT_SYMBOLS).split('@ticker'),
    ).toHaveLength(11);
  });

  it.each([[[]], [['btcusdt']], [['BTC/USDT']], [['BTCUSDT', 'BTCUSDT']]])(
    'rejects invalid symbols: %s',
    (symbols) => {
      expect(() => createCombinedStreamUrl(symbols)).toThrow();
    },
  );

  it.each(['https://example.com/stream', 'wss://example.com/stream?x=1'])(
    'rejects invalid endpoints: %s',
    (endpoint) => {
      expect(() => createCombinedStreamUrl(['BTCUSDT'], endpoint)).toThrow();
    },
  );
});

describe('BinanceWebSocket', () => {
  it('creates one socket, dispatches valid ticks and forwards lifecycle events', () => {
    const socket = createSocket();
    const socketFactory = vi.fn(() => socket);
    const onTicker = vi.fn();
    const onOpen = vi.fn();
    const onError = vi.fn();
    const onClose = vi.fn();
    const service = new BinanceWebSocket({
      symbols: ['BTCUSDT'],
      socketFactory,
      onTicker,
      onOpen,
      onError,
      onClose,
    });

    service.connect();
    service.connect();
    expect(socketFactory).toHaveBeenCalledOnce();
    expect(socketFactory).toHaveBeenCalledWith(
      'wss://stream.binance.com:9443/stream?streams=btcusdt@ticker',
    );

    socket.onopen?.(new Event('open'));
    socket.onerror?.(new Event('error'));
    socket.onmessage?.(new MessageEvent('message', { data: 'invalid' }));
    socket.onmessage?.(
      new MessageEvent('message', {
        data: JSON.stringify({
          stream: 'btcusdt@ticker',
          data: {
            e: '24hrTicker',
            E: 123,
            s: 'BTCUSDT',
            c: '1.2',
            P: '-3',
            q: '4',
          },
        }),
      }),
    );
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledOnce();
    expect(onTicker).toHaveBeenCalledOnce();
    expect(onTicker).toHaveBeenCalledWith({
      symbol: 'BTCUSDT',
      price: 1.2,
      change24h: -3,
      volume24h: 4,
      eventTime: 123,
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('ignores stale callbacks and disposes without reconnecting', () => {
    const first = createSocket();
    const second = createSocket();
    const socketFactory = vi
      .fn()
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);
    const onTicker = vi.fn();
    const onClose = vi.fn();
    const onOpen = vi.fn();
    const onError = vi.fn();
    const service = new BinanceWebSocket({
      socketFactory,
      onTicker,
      onClose,
      onOpen,
      onError,
    });
    service.connect();
    const staleMessage = first.onmessage;
    const staleClose = first.onclose;
    const staleOpen = first.onopen;
    const staleError = first.onerror;

    // CloseEvent is not available in Node; the callback only forwards the event.
    const closeEvent = new Event('close') as CloseEvent;
    first.onclose?.(closeEvent);
    expect(onClose).toHaveBeenCalledWith(closeEvent);
    service.connect();
    staleClose?.(closeEvent);
    staleOpen?.(new Event('open'));
    staleError?.(new Event('error'));
    staleMessage?.(
      new MessageEvent('message', {
        data: JSON.stringify({
          stream: 'btcusdt@ticker',
          data: {
            e: '24hrTicker',
            E: 123,
            s: 'BTCUSDT',
            c: '1',
            P: '2',
            q: '3',
          },
        }),
      }),
    );
    expect(onClose).toHaveBeenCalledOnce();
    expect(onTicker).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();

    service.dispose();
    service.dispose();
    expect(second.close).toHaveBeenCalledOnce();
    expect(second.onclose).toBeNull();
    expect(() => service.connect()).toThrow('disposed');
    expect(socketFactory).toHaveBeenCalledTimes(2);
  });
});
