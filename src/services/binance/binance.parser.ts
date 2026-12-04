import type { BinanceTicker } from './binance.types';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseNumber(value: unknown): number | null {
  if (
    typeof value !== 'string' ||
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)
  ) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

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

  if (!isObject(envelope) || !isObject(envelope.data)) return null;
  const { stream, data } = envelope;
  const { s: symbol, e: eventType, E: eventTime } = data;

  if (
    typeof symbol !== 'string' ||
    !allowedSymbols.has(symbol) ||
    stream !== `${symbol.toLowerCase()}@ticker` ||
    eventType !== '24hrTicker' ||
    typeof eventTime !== 'number' ||
    !Number.isSafeInteger(eventTime) ||
    eventTime < 0
  ) {
    return null;
  }

  const price = parseNumber(data.c);
  const change24h = parseNumber(data.P);
  const volume24h = parseNumber(data.q);
  const priceChange24h = data.p === undefined ? undefined : parseNumber(data.p);
  if (
    price === null ||
    change24h === null ||
    volume24h === null ||
    priceChange24h === null
  ) {
    return null;
  }

  return {
    symbol,
    price,
    change24h,
    ...(priceChange24h === undefined ? {} : { priceChange24h }),
    volume24h,
    eventTime,
  };
}
