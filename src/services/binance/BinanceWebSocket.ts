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
  onTicker: (ticker: BinanceTicker) => void;
  onOpen?: (event: Event) => void;
  onError: (event: Event) => void;
  onClose: (event: CloseEvent) => void;
}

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
  private socket: SocketTransport | null = null;
  private disposed = false;

  constructor(private readonly options: BinanceWebSocketOptions) {
    const symbols = options.symbols ?? DEFAULT_SYMBOLS;
    this.url = createCombinedStreamUrl(symbols, options.endpoint);
    this.symbols = new Set(symbols);
    this.socketFactory = options.socketFactory ?? ((url) => new WebSocket(url));
  }

  connect(): void {
    if (this.disposed)
      throw new Error('Cannot connect a disposed WebSocket service');
    if (this.socket) return;

    const socket = this.socketFactory(this.url);
    this.socket = socket;

    socket.onopen = (event) => {
      if (this.socket === socket) this.options.onOpen?.(event);
    };
    socket.onerror = (event) => {
      if (this.socket === socket) this.options.onError(event);
    };
    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      const ticker = parseBinanceTicker(event.data, this.symbols);
      if (ticker) this.options.onTicker(ticker);
    };
    socket.onclose = (event) => {
      if (this.socket !== socket) return;
      this.socket = null;
      this.options.onClose(event);
    };
  }

  dispose(): void {
    this.disposed = true;
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;

    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    socket.close();
  }
}
