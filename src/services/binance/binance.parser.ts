import { z } from 'zod';
import type { BinanceTicker } from './binance.types';

const decimal = z
  .string()
  .regex(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i)
  .transform(Number)
  .pipe(z.number());

const tickerMessageSchema = z.object({
  stream: z.string(),
  data: z.object({
    e: z.literal('24hrTicker'),
    E: z.number().int().nonnegative(),
    s: z.string(),
    c: decimal,
    P: decimal,
    q: decimal,
    p: decimal.optional(),
  }),
});

/**
 * Parses a combined-stream ticker using Binance's 24-hour ticker fields.
 * @see https://developers.binance.com/en/docs/catalog/core-trading-spot-trading/api/ws-streams/~#ticker
 */
export function parseBinanceTicker(
  message: unknown,
  allowedSymbols: ReadonlySet<string>,
): BinanceTicker | null {
  if (typeof message !== 'string') return null;

  let envelope: unknown;
  try {
    envelope = JSON.parse(message);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }

  const parsed = tickerMessageSchema.safeParse(envelope);
  if (!parsed.success) return null;

  const { stream, data } = parsed.data;
  const { s: symbol, E: eventTime } = data;
  if (
    !allowedSymbols.has(symbol) ||
    stream !== `${symbol.toLowerCase()}@ticker`
  ) {
    return null;
  }

  return {
    symbol,
    price: data.c,
    change24h: data.P,
    ...(data.p === undefined ? {} : { priceChange24h: data.p }),
    volume24h: data.q,
    eventTime,
  };
}
