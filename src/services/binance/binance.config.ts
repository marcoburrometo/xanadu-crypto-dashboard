export const DEFAULT_ENDPOINT = 'wss://stream.binance.com:9443/stream';

export const DEFAULT_SYMBOLS = [
  'BTCUSDT',
  'ETHUSDT',
  'SOLUSDT',
  'BNBUSDT',
  'XRPUSDT',
  'ADAUSDT',
  'DOGEUSDT',
  'AVAXUSDT',
  'LINKUSDT',
  'DOTUSDT',
] as const;

export const CONNECTION_TIMEOUT_MS = 10_000;
export const RETRY_BASE_MS = 1_000;
export const RETRY_MAX_MS = 30_000;
