import type { UnknownAction } from 'redux';
import { z } from 'zod';
import {
  binanceTickerSchema,
  type BinanceTicker,
} from '../../services/binance/binance.types';

const tickerReceivedSchema = z.object({
  type: z.literal('market/tickerReceived'),
  payload: z.object({
    ticker: binanceTickerSchema,
    receivedAt: z.number(),
  }),
});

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
  return (
    action.type === 'market/tickerReceived' &&
    tickerReceivedSchema.safeParse(action).success
  );
}
