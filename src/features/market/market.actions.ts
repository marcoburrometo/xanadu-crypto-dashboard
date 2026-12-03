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
  return action.type === 'market/tickerReceived';
}
