import { List, Map, Record } from 'immutable';

export interface Ticker {
  price: number;
  previousPrice: number | null;
  change24h: number;
  volume24h: number;
  eventTime: number;
  updateSequence: number;
}

export const MarketState = Record({
  tickers: Map<string, Record<Ticker>>(),
  symbols: List<string>(),
});

export type MarketState = ReturnType<typeof MarketState>;

export function marketReducer(state: MarketState = MarketState()): MarketState {
  return state;
}
