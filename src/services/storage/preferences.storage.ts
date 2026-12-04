import { z } from 'zod';
import { DEFAULT_SYMBOLS } from '../binance/binance.config';

export type PreferencesStorage = Pick<Storage, 'getItem' | 'setItem'>;

const STORAGE_KEY = 'xanadu.preferences';
const storedPreferencesSchema = z.object({
  version: z.literal(1),
  pinnedSymbols: z.array(z.string()),
});

export function getBrowserStorage(): PreferencesStorage | undefined {
  if (typeof window === 'undefined') return undefined;

  try {
    return window.localStorage;
  } catch (error) {
    console.error('Unable to access saved preferences', error);
    return undefined;
  }
}

export function readPinnedSymbols(storage: PreferencesStorage): string[] {
  let value: string | null;
  try {
    value = storage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error('Unable to read saved preferences', error);
    return [];
  }
  if (value === null) return [];

  let data: unknown;
  try {
    data = JSON.parse(value);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.error('Saved preferences contain invalid JSON', error);
    return [];
  }

  const parsed = storedPreferencesSchema.safeParse(data);
  if (!parsed.success) {
    console.error('Saved preferences have an invalid format', parsed.error);
    return [];
  }

  const symbols = parsed.data.pinnedSymbols.filter((symbol) =>
    DEFAULT_SYMBOLS.some((configured) => configured === symbol),
  );
  if (symbols.length !== parsed.data.pinnedSymbols.length) {
    console.warn('Saved preferences contain unconfigured symbols');
  }
  return symbols;
}

export function savePinnedSymbols(
  storage: PreferencesStorage,
  symbols: readonly string[],
): void {
  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, pinnedSymbols: symbols }),
    );
  } catch (error) {
    console.error('Unable to save pinned pairs', error);
  }
}
