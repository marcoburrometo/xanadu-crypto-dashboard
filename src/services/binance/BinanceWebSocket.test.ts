import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BinanceWebSocket,
  createCombinedStreamUrl,
  type SocketTransport,
} from './BinanceWebSocket';
import { DEFAULT_SYMBOLS } from './binance.config';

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
  vi.useRealTimers();
});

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
    expect(onTicker).toHaveBeenCalledOnce();
    expect(onTicker).toHaveBeenCalledWith({
      symbol: 'BTCUSDT',
      price: 1.2,
      change24h: -3,
      volume24h: 4,
      eventTime: 123,
    });
    socket.onerror?.(new Event('error'));
    expect(onError).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
    service.dispose();
  });

  it('ignores stale callbacks and disposes without reconnecting', () => {
    vi.useFakeTimers();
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
      random: () => 0.5,
      retryBaseMs: 100,
      eventTarget: null,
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
    vi.advanceTimersByTime(50);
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

  it('retries with jittered exponential delays capped at the configured maximum', () => {
    vi.useFakeTimers();
    const sockets: SocketTransport[] = [];
    const socketFactory = vi.fn(() => {
      const socket = createSocket();
      sockets.push(socket);
      return socket;
    });
    const onRetry = vi.fn();
    const service = new BinanceWebSocket({
      socketFactory,
      onTicker: vi.fn(),
      onError: vi.fn(),
      onRetry,
      random: () => 0.5,
      retryBaseMs: 100,
      retryMaxMs: 250,
      eventTarget: null,
    });

    service.connect();
    sockets[0].onclose?.(new Event('close') as CloseEvent);
    expect(onRetry).toHaveBeenLastCalledWith(1, 50);
    vi.advanceTimersByTime(50);
    expect(socketFactory).toHaveBeenCalledTimes(2);

    sockets[1].onclose?.(new Event('close') as CloseEvent);
    expect(onRetry).toHaveBeenLastCalledWith(2, 100);
    vi.advanceTimersByTime(100);
    sockets[2].onclose?.(new Event('close') as CloseEvent);
    expect(onRetry).toHaveBeenLastCalledWith(3, 125);
    vi.advanceTimersByTime(125);
    sockets[3].onclose?.(new Event('close') as CloseEvent);
    expect(onRetry).toHaveBeenLastCalledWith(4, 125);

    service.dispose();
    vi.runOnlyPendingTimers();
    expect(socketFactory).toHaveBeenCalledTimes(4);
  });

  it('closes a connection that times out and retries', () => {
    vi.useFakeTimers();
    const first = createSocket();
    const second = createSocket();
    const socketFactory = vi
      .fn()
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);
    const onError = vi.fn();
    const service = new BinanceWebSocket({
      socketFactory,
      onTicker: vi.fn(),
      onError,
      random: () => 0.5,
      retryBaseMs: 100,
      connectionTimeoutMs: 200,
      eventTarget: null,
    });

    service.connect();
    vi.advanceTimersByTime(200);
    expect(first.close).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'WebSocket connection timed out' }),
    );
    vi.advanceTimersByTime(50);
    expect(socketFactory).toHaveBeenCalledTimes(2);
    expect(second.onopen).toBeTypeOf('function');
    service.dispose();
  });

  it('calls browser timers with the global object as their receiver', () => {
    vi.useFakeTimers();
    const setTimer = vi.spyOn(globalThis, 'setTimeout');
    const clearTimer = vi.spyOn(globalThis, 'clearTimeout');
    const socket = createSocket();
    const service = new BinanceWebSocket({
      socketFactory: vi.fn(() => socket),
      onTicker: vi.fn(),
      onError: vi.fn(),
      eventTarget: null,
    });

    service.connect();
    socket.onclose?.(new Event('close') as CloseEvent);
    service.dispose();

    expect(setTimer).toHaveBeenCalledTimes(2);
    expect(clearTimer).toHaveBeenCalledTimes(2);
    expect(setTimer.mock.contexts).toEqual([globalThis, globalThis]);
    expect(clearTimer.mock.contexts).toEqual([globalThis, globalThis]);
  });

  it('pauses while offline and reconnects immediately when the browser is online', () => {
    const network = new EventTarget();
    let online = false;
    const socketFactory = vi.fn(createSocket);
    const onRetry = vi.fn();
    const service = new BinanceWebSocket({
      socketFactory,
      onTicker: vi.fn(),
      onError: vi.fn(),
      onRetry,
      eventTarget: network,
      isOnline: () => online,
    });

    service.connect();
    expect(socketFactory).not.toHaveBeenCalled();
    expect(onRetry).toHaveBeenLastCalledWith(0, null);

    online = true;
    network.dispatchEvent(new Event('online'));
    expect(socketFactory).toHaveBeenCalledOnce();
    const activeSocket = socketFactory.mock.results[0].value;
    const staleClose = activeSocket.onclose;

    online = false;
    network.dispatchEvent(new Event('offline'));
    staleClose?.(new Event('close') as CloseEvent);
    expect(activeSocket.close).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenLastCalledWith(0, null);

    online = true;
    network.dispatchEvent(new Event('online'));
    expect(socketFactory).toHaveBeenCalledTimes(2);
    service.dispose();
    network.dispatchEvent(new Event('online'));
    expect(socketFactory).toHaveBeenCalledTimes(2);
  });

  it('caps the default retry delay at 30 seconds', () => {
    vi.useFakeTimers();
    const sockets: SocketTransport[] = [];
    const socketFactory = vi.fn(() => {
      const socket = createSocket();
      sockets.push(socket);
      return socket;
    });
    const onRetry = vi.fn();
    const service = new BinanceWebSocket({
      socketFactory,
      onTicker: vi.fn(),
      onError: vi.fn(),
      onRetry,
      random: () => 0.999,
      eventTarget: null,
    });

    service.connect();
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      sockets[attempt - 1].onclose?.(new Event('close') as CloseEvent);
      vi.advanceTimersByTime(onRetry.mock.lastCall?.[1] ?? 0);
    }

    expect(onRetry).toHaveBeenLastCalledWith(6, 29_970);
    expect(onRetry.mock.lastCall?.[1]).toBeLessThanOrEqual(30_000);
    service.dispose();
  });

  it('does not reconnect after disposal and ignores callbacks from the old socket', () => {
    vi.useFakeTimers();
    const socket = createSocket();
    const socketFactory = vi.fn(() => socket);
    const onRetry = vi.fn();
    const onTicker = vi.fn();
    const service = new BinanceWebSocket({
      socketFactory,
      onTicker,
      onError: vi.fn(),
      onRetry,
      random: () => 0.5,
      retryBaseMs: 100,
      eventTarget: null,
    });

    service.connect();
    const oldClose = socket.onclose;
    const oldMessage = socket.onmessage;
    service.dispose();
    oldClose?.(new Event('close') as CloseEvent);
    oldMessage?.(new MessageEvent('message', { data: '{}' }));
    vi.advanceTimersByTime(1000);

    expect(socket.close).toHaveBeenCalledOnce();
    expect(onRetry).not.toHaveBeenCalled();
    expect(onTicker).not.toHaveBeenCalled();
    expect(socketFactory).toHaveBeenCalledOnce();
  });
});
