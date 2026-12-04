export interface BinanceTicker {
  symbol: string;
  price: number;
  change24h: number;
  priceChange24h?: number;
  volume24h: number;
  eventTime: number;
}
