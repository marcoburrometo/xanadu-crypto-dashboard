import type { UnknownAction } from 'redux';
import type { BinanceTicker } from '../../services/binance/binance.types';

export function tickerReceived(ticker: BinanceTicker, receivedAt: number) {
  return {
    type: 'market/tickerReceived',
    payload: { ticker, receivedAt },
  } as const;
}

export type TickerReceivedAction = ReturnType<typeof tickerReceived>;

export function isTickerReceived(
  action: UnknownAction,
): action is TickerReceivedAction {
  if (
    action.type !== 'market/tickerReceived' ||
    typeof action.payload !== 'object' ||
    action.payload === null ||
    !('ticker' in action.payload) ||
    !('receivedAt' in action.payload) ||
    typeof action.payload.receivedAt !== 'number'
  ) {
    return false;
  }

  const ticker = action.payload.ticker;
  return (
    typeof ticker === 'object' &&
    ticker !== null &&
    'symbol' in ticker &&
    typeof ticker.symbol === 'string' &&
    'price' in ticker &&
    typeof ticker.price === 'number' &&
    'change24h' in ticker &&
    typeof ticker.change24h === 'number' &&
    (!('priceChange24h' in ticker) ||
      ticker.priceChange24h === undefined ||
      typeof ticker.priceChange24h === 'number') &&
    'volume24h' in ticker &&
    typeof ticker.volume24h === 'number' &&
    'eventTime' in ticker &&
    typeof ticker.eventTime === 'number'
  );
}
