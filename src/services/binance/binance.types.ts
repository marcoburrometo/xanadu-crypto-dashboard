import { z } from 'zod';

export const binanceTickerSchema = z.object({
  symbol: z.string(),
  price: z.number(),
  change24h: z.number(),
  priceChange24h: z.number().optional(),
  volume24h: z.number(),
  eventTime: z.number(),
});

export type BinanceTicker = z.infer<typeof binanceTickerSchema>;
