import { parseBinanceTicker } from './binance.parser';
import { DEFAULT_SYMBOLS, type BinanceTicker } from './binance.types';

const DEFAULT_ENDPOINT = 'wss://stream.binance.com:9443/stream';

export interface SocketTransport {
  onopen: ((event: Event) => void) | null;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onclose: ((event: CloseEvent) => void) | null;
  close(): void;
}

export interface BinanceWebSocketOptions {
  symbols?: readonly string[];
  endpoint?: string;
  socketFactory?: (url: string) => SocketTransport;
  eventTarget?: Pick<
    EventTarget,
    'addEventListener' | 'removeEventListener'
  > | null;
  isOnline?: () => boolean;
  random?: () => number;
  connectionTimeoutMs?: number;
  retryBaseMs?: number;
  retryMaxMs?: number;
  onTicker: (ticker: BinanceTicker) => void;
  onOpen?: (event: Event) => void;
  onConnecting?: () => void;
  onRetry?: (retryCount: number, delayMs: number | null) => void;
  onError: (error: unknown) => void;
  onClose?: (event: CloseEvent) => void;
}

const CONNECTION_TIMEOUT_MS = 10_000;
const RETRY_BASE_MS = 1_000;
const RETRY_MAX_MS = 30_000;

export function createCombinedStreamUrl(
  symbols: readonly string[],
  endpoint = DEFAULT_ENDPOINT,
): string {
  const parsedEndpoint = new URL(endpoint);
  if (
    !['ws:', 'wss:'].includes(parsedEndpoint.protocol) ||
    parsedEndpoint.search ||
    parsedEndpoint.hash
  ) {
    throw new Error(
      'WebSocket endpoint must be a ws(s) URL without a query or fragment',
    );
  }
  if (
    symbols.length === 0 ||
    symbols.some((symbol) => !/^[A-Z0-9]+$/.test(symbol)) ||
    new Set(symbols).size !== symbols.length
  ) {
    throw new Error('Symbols must be unique, uppercase alphanumeric strings');
  }

  const streams = symbols.map((symbol) => `${symbol.toLowerCase()}@ticker`);
  return `${parsedEndpoint.toString()}?streams=${streams.join('/')}`;
}

/**
 * Manages one Binance combined stream and reconnects after failures.
 * Retries pause while offline and use capped exponential backoff with jitter.
 * @see https://developers.binance.com/en/docs/catalog/core-trading-spot-trading/api/ws-streams/~#ticker
 */
export class BinanceWebSocket {
  private readonly url: string;
  private readonly symbols: ReadonlySet<string>;
  private readonly socketFactory: (url: string) => SocketTransport;
  private readonly eventTarget: NonNullable<
    BinanceWebSocketOptions['eventTarget']
  > | null;
  private readonly isOnline: () => boolean;
  private readonly random: () => number;
  private socket: SocketTransport | null = null;
  private connectionTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryCount = 0;
  private lifecycle: 'idle' | 'running' | 'disposed' = 'idle';

  constructor(private readonly options: BinanceWebSocketOptions) {
    const symbols = options.symbols ?? DEFAULT_SYMBOLS;
    this.url = createCombinedStreamUrl(symbols, options.endpoint);
    this.symbols = new Set(symbols);
    this.socketFactory = options.socketFactory ?? ((url) => new WebSocket(url));
    this.eventTarget =
      options.eventTarget ?? (typeof window === 'undefined' ? null : window);
    this.isOnline =
      options.isOnline ??
      (() => typeof navigator === 'undefined' || navigator.onLine !== false);
    this.random = options.random ?? Math.random;
  }

  /**
   * Starts the connection and network listeners. Repeated calls are ignored.
   * @throws If the service has already been disposed.
   */
  connect(): void {
    if (this.lifecycle === 'disposed')
      throw new Error('Cannot connect a disposed WebSocket service');
    if (this.lifecycle === 'running') return;

    this.lifecycle = 'running';
    this.eventTarget?.addEventListener('online', this.handleOnline);
    this.eventTarget?.addEventListener('offline', this.handleOffline);
    if (this.isOnline()) {
      this.openSocket();
    } else {
      this.options.onRetry?.(this.retryCount, null);
    }
  }

  /**
   * Permanently stops the service, clears timers and closes the active socket.
   */
  dispose(): void {
    if (this.lifecycle === 'disposed') return;
    this.lifecycle = 'disposed';
    this.eventTarget?.removeEventListener('online', this.handleOnline);
    this.eventTarget?.removeEventListener('offline', this.handleOffline);
    this.clearConnectionTimer();
    this.clearRetryTimer();

    if (this.socket) this.releaseSocket(this.socket, true);
  }

  private readonly handleOnline = () => {
    if (this.lifecycle !== 'running' || this.socket || this.retryTimer) return;
    this.openSocket();
  };

  private readonly handleOffline = () => {
    if (this.lifecycle !== 'running') return;
    this.clearRetryTimer();

    if (this.socket) this.releaseSocket(this.socket, true);

    this.options.onRetry?.(this.retryCount, null);
  };

  private openSocket(): void {
    if (this.lifecycle !== 'running' || this.socket) return;
    if (!this.isOnline()) {
      this.options.onRetry?.(this.retryCount, null);
      return;
    }

    this.options.onConnecting?.();

    let socket: SocketTransport;
    try {
      socket = this.socketFactory(this.url);
    } catch (error) {
      this.options.onError(error);
      this.scheduleRetry();
      return;
    }

    this.socket = socket;
    this.connectionTimer = setTimeout(
      () =>
        this.failSocket(socket, new Error('WebSocket connection timed out')),
      this.options.connectionTimeoutMs ?? CONNECTION_TIMEOUT_MS,
    );

    socket.onopen = (event) => {
      if (this.socket !== socket) return;
      this.clearConnectionTimer();
      this.retryCount = 0;
      this.options.onOpen?.(event);
    };
    socket.onerror = (event) => {
      this.failSocket(socket, event);
    };
    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      const ticker = parseBinanceTicker(event.data, this.symbols);
      if (ticker) this.options.onTicker(ticker);
    };
    socket.onclose = (event) => {
      if (!this.releaseSocket(socket)) return;
      this.options.onClose?.(event);
      this.scheduleRetry();
    };
  }

  private failSocket(socket: SocketTransport, error: unknown): void {
    if (!this.releaseSocket(socket, true)) return;
    this.options.onError(error);
    this.scheduleRetry();
  }

  /** Schedules one retry, or waits for the online event if offline. */
  private scheduleRetry(): void {
    if (this.lifecycle !== 'running' || this.retryTimer) return;

    this.retryCount += 1;
    if (!this.isOnline()) {
      this.options.onRetry?.(this.retryCount, null);
      return;
    }

    const ceiling = Math.min(
      (this.options.retryBaseMs ?? RETRY_BASE_MS) *
        2 ** Math.min(this.retryCount - 1, 30),
      this.options.retryMaxMs ?? RETRY_MAX_MS,
    );
    const random = Math.min(Math.max(this.random(), 0), 0.999999999);
    const delay = Math.floor(random * ceiling);
    this.options.onRetry?.(this.retryCount, delay);
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.openSocket();
    }, delay);
  }

  private clearConnectionTimer(): void {
    if (this.connectionTimer === null) return;
    clearTimeout(this.connectionTimer);
    this.connectionTimer = null;
  }

  private clearRetryTimer(): void {
    if (this.retryTimer === null) return;
    clearTimeout(this.retryTimer);
    this.retryTimer = null;
  }

  /** Releases only the current socket, ignoring callbacks from older sockets. */
  private releaseSocket(socket: SocketTransport, close = false): boolean {
    if (this.socket !== socket) return false;
    this.socket = null;
    this.clearConnectionTimer();
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    if (close) socket.close();
    return true;
  }
}
