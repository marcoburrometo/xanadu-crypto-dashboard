import { z } from 'zod';
import {
  brandSchema,
  type Brand,
} from '../../features/preferences/preferences.reducer';
import { DEFAULT_SYMBOLS } from '../binance/binance.config';

export type PreferencesStorage = Pick<Storage, 'getItem' | 'setItem'>;

const STORAGE_KEY = 'xanadu.preferences';
const storedPreferencesSchema = z.object({
  version: z.literal(1),
  pinnedSymbols: z.array(z.string()),
  brand: z.unknown().optional(),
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

export function readPreferences(storage: PreferencesStorage): {
  pinnedSymbols: string[];
  brand?: Brand;
} {
  let value: string | null;
  try {
    value = storage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error('Unable to read saved preferences', error);
    return { pinnedSymbols: [] };
  }
  if (value === null) return { pinnedSymbols: [] };

  let data: unknown;
  try {
    data = JSON.parse(value);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.error('Saved preferences contain invalid JSON', error);
    return { pinnedSymbols: [] };
  }

  const parsed = storedPreferencesSchema.safeParse(data);
  if (!parsed.success) {
    console.error('Saved preferences have an invalid format', parsed.error);
    return { pinnedSymbols: [] };
  }

  const symbols = parsed.data.pinnedSymbols.filter((symbol) =>
    DEFAULT_SYMBOLS.some((configured) => configured === symbol),
  );
  if (symbols.length !== parsed.data.pinnedSymbols.length) {
    console.warn('Saved preferences contain unconfigured symbols');
  }
  if (parsed.data.brand === undefined) return { pinnedSymbols: symbols };

  const brand = brandSchema.safeParse(parsed.data.brand);
  if (!brand.success) {
    console.error('Saved preferences contain an invalid brand', brand.error);
    return { pinnedSymbols: symbols };
  }
  return { pinnedSymbols: symbols, brand: brand.data };
}

export function savePreferences(
  storage: PreferencesStorage,
  symbols: readonly string[],
  brand: Brand,
): void {
  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, pinnedSymbols: symbols, brand }),
    );
  } catch (error) {
    console.error('Unable to save preferences', error);
  }
}
