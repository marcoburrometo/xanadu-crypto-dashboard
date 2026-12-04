import { List, Map, Record, type RecordOf } from 'immutable';
import type { UnknownAction } from 'redux';
import { DEFAULT_SYMBOLS } from '../../services/binance/binance.config';
import { isTickerReceived } from './market.actions';

export interface Ticker {
  price: number;
  previousPrice: number | null;
  change24h: number;
  priceChange24h: number | null;
  volume24h: number;
  eventTime: number;
  updateSequence: number;
}

export const TickerRecord = Record<Ticker>({
  price: 0,
  previousPrice: null,
  change24h: 0,
  priceChange24h: null,
  volume24h: 0,
  eventTime: 0,
  updateSequence: 0,
});

export const MarketState = Record({
  tickers: Map<string, RecordOf<Ticker>>(),
  symbols: List<string>(DEFAULT_SYMBOLS),
});

export type MarketState = ReturnType<typeof MarketState>;

export function marketReducer(
  state: MarketState = MarketState(),
  action: UnknownAction,
): MarketState {
  if (!isTickerReceived(action)) return state;

  const { symbol, price, change24h, priceChange24h, volume24h, eventTime } =
    action.payload.ticker;
  if (!state.symbols.includes(symbol)) return state;

  const previous = state.tickers.get(symbol);
  const priceChanged = previous !== undefined && previous.price !== price;
  const ticker = (previous ?? TickerRecord()).merge({
    price,
    previousPrice: priceChanged
      ? previous.price
      : (previous?.previousPrice ?? null),
    change24h,
    priceChange24h: priceChange24h ?? null,
    volume24h,
    eventTime,
    updateSequence: previous
      ? previous.updateSequence + Number(priceChanged)
      : 0,
  });

  return state.set('tickers', state.tickers.set(symbol, ticker));
}
