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

export interface BinanceTicker {
  symbol: string;
  price: number;
  change24h: number;
  priceChange24h?: number;
  volume24h: number;
  eventTime: number;
}
