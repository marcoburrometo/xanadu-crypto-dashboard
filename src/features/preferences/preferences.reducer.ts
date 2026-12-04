import { Record, Set } from 'immutable';
import type { UnknownAction } from 'redux';
import { DEFAULT_SYMBOLS } from '../../services/binance/binance.config';

export type Brand = 'protrader' | 'cryptofun';

export const PreferencesState = Record({
  pinnedSymbols: Set<string>(),
  brand: 'protrader' as Brand,
});

export type PreferencesState = ReturnType<typeof PreferencesState>;

export const brandSelected = (brand: Brand) =>
  ({
    type: 'preferences/brandSelected',
    payload: brand,
  }) as const;

export type BrandSelectedAction = ReturnType<typeof brandSelected>;

export const pinToggled = (symbol: string) =>
  ({ type: 'preferences/pinToggled', payload: symbol }) as const;

export type PinToggledAction = ReturnType<typeof pinToggled>;

export function preferencesReducer(
  state: PreferencesState = PreferencesState(),
  action: UnknownAction,
): PreferencesState {
  if (
    action.type === 'preferences/pinToggled' &&
    typeof action.payload === 'string'
  ) {
    const symbol = action.payload;
    if (!DEFAULT_SYMBOLS.some((configured) => configured === symbol)) {
      console.warn('Cannot pin an unconfigured symbol', symbol);
      return state;
    }

    return state.update('pinnedSymbols', (symbols) =>
      symbols.has(symbol) ? symbols.remove(symbol) : symbols.add(symbol),
    );
  }

  if (
    action.type === 'preferences/brandSelected' &&
    (action.payload === 'protrader' || action.payload === 'cryptofun')
  ) {
    return state.set('brand', action.payload);
  }

  return state;
}
