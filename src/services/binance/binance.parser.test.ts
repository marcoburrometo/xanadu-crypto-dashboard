import { describe, expect, it } from 'vitest';
import { parseBinanceTicker } from './binance.parser';

const symbols = new Set(['BTCUSDT', 'ETHUSDT']);
const valid = {
  stream: 'btcusdt@ticker',
  data: {
    e: '24hrTicker',
    E: 1_700_000_000_000,
    s: 'BTCUSDT',
    c: '94250.12',
    P: '-2.35',
    q: '1245678.90',
  },
};

describe('parseBinanceTicker', () => {
  it('normalizes a combined-stream ticker', () => {
    expect(parseBinanceTicker(JSON.stringify(valid), symbols)).toEqual({
      symbol: 'BTCUSDT',
      price: 94250.12,
      change24h: -2.35,
      volume24h: 1245678.9,
      eventTime: 1_700_000_000_000,
    });
  });

  it('includes the absolute 24-hour price change when provided', () => {
    const data = { ...valid.data, p: '-2245.12340000' };
    expect(
      parseBinanceTicker(JSON.stringify({ ...valid, data }), symbols),
    ).toMatchObject({ priceChange24h: -2245.1234 });
  });

  it.each([
    'not json',
    'null',
    '[]',
    JSON.stringify({ ...valid, stream: 'ethusdt@ticker' }),
    JSON.stringify({ ...valid, data: { ...valid.data, s: 'SOLUSDT' } }),
    JSON.stringify({ ...valid, data: { ...valid.data, e: 'trade' } }),
    JSON.stringify({ ...valid, data: { ...valid.data, E: '123' } }),
    JSON.stringify({ ...valid, data: { ...valid.data, E: -1 } }),
    JSON.stringify({ ...valid, data: { ...valid.data, c: '' } }),
    JSON.stringify({ ...valid, data: { ...valid.data, c: 'Infinity' } }),
    JSON.stringify({ ...valid, data: { ...valid.data, P: '1e999' } }),
    JSON.stringify({ ...valid, data: { ...valid.data, p: 'invalid' } }),
    JSON.stringify({ ...valid, data: { ...valid.data, q: '0x10' } }),
    JSON.stringify({ ...valid, data: { ...valid.data, q: 42 } }),
  ])('ignores malformed or unexpected input: %s', (message) => {
    expect(parseBinanceTicker(message, symbols)).toBeNull();
  });

  it('ignores non-text messages', () => {
    expect(parseBinanceTicker(valid, symbols)).toBeNull();
  });
});
