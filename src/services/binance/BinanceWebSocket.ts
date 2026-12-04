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
  eventTarget?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null;
  isOnline?: () => boolean;
  setTimer?: (
    callback: () => void,
    delayMs: number,
  ) => ReturnType<typeof setTimeout>;
  clearTimer?: (timer: ReturnType<typeof setTimeout>) => void;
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

export class BinanceWebSocket {
  private readonly url: string;
  private readonly symbols: ReadonlySet<string>;
  private readonly socketFactory: (url: string) => SocketTransport;
  private readonly eventTarget: BinanceWebSocketOptions['eventTarget'];
  private readonly isOnline: () => boolean;
  private readonly setTimer: NonNullable<BinanceWebSocketOptions['setTimer']>;
  private readonly clearTimer: NonNullable<
    BinanceWebSocketOptions['clearTimer']
  >;
  private readonly random: () => number;
  private socket: SocketTransport | null = null;
  private connectionTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryCount = 0;
  private started = false;
  private disposed = false;

  constructor(private readonly options: BinanceWebSocketOptions) {
    const symbols = options.symbols ?? DEFAULT_SYMBOLS;
    this.url = createCombinedStreamUrl(symbols, options.endpoint);
    this.symbols = new Set(symbols);
    this.socketFactory = options.socketFactory ?? ((url) => new WebSocket(url));
    this.eventTarget =
      options.eventTarget === undefined
        ? typeof window === 'undefined'
          ? null
          : window
        : options.eventTarget;
    this.isOnline =
      options.isOnline ??
      (() => typeof navigator === 'undefined' || navigator.onLine !== false);
    this.setTimer = options.setTimer ?? setTimeout;
    this.clearTimer = options.clearTimer ?? clearTimeout;
    this.random = options.random ?? Math.random;
  }

  connect(): void {
    if (this.disposed)
      throw new Error('Cannot connect a disposed WebSocket service');
    if (this.started) return;

    this.started = true;
    this.eventTarget?.addEventListener('online', this.handleOnline);
    this.eventTarget?.addEventListener('offline', this.handleOffline);
    if (this.isOnline()) {
      this.openSocket();
    } else {
      this.options.onRetry?.(this.retryCount, null);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.started = false;
    this.eventTarget?.removeEventListener('online', this.handleOnline);
    this.eventTarget?.removeEventListener('offline', this.handleOffline);
    this.clearConnectionTimer();
    this.clearRetryTimer();

    const socket = this.socket;
    this.socket = null;
    if (socket) {
      this.detachSocket(socket);
      socket.close();
    }
  }

  private readonly handleOnline = () => {
    if (!this.started || this.disposed || this.socket || this.retryTimer)
      return;
    this.openSocket();
  };

  private readonly handleOffline = () => {
    if (!this.started || this.disposed) return;
    this.clearRetryTimer();

    const socket = this.socket;
    if (socket) {
      this.clearConnectionTimer();
      this.socket = null;
      this.detachSocket(socket);
      socket.close();
    }

    this.options.onRetry?.(this.retryCount, null);
  };

  private openSocket(): void {
    if (!this.started || this.disposed || this.socket) return;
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
    this.connectionTimer = this.setTimer(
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
      if (this.socket !== socket) return;
      this.clearConnectionTimer();
      this.socket = null;
      this.options.onClose?.(event);
      this.scheduleRetry();
    };
  }

  private failSocket(socket: SocketTransport, error: unknown): void {
    if (this.socket !== socket) return;
    this.clearConnectionTimer();
    this.socket = null;
    this.detachSocket(socket);
    socket.close();
    this.options.onError(error);
    this.scheduleRetry();
  }

  private scheduleRetry(): void {
    if (!this.started || this.disposed || this.retryTimer) return;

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
    this.retryTimer = this.setTimer(() => {
      this.retryTimer = null;
      this.openSocket();
    }, delay);
  }

  private clearConnectionTimer(): void {
    if (this.connectionTimer === null) return;
    this.clearTimer(this.connectionTimer);
    this.connectionTimer = null;
  }

  private clearRetryTimer(): void {
    if (this.retryTimer === null) return;
    this.clearTimer(this.retryTimer);
    this.retryTimer = null;
  }

  private detachSocket(socket: SocketTransport): void {
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
  }
}
