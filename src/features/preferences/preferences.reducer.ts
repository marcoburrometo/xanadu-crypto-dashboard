import { Record, Set } from 'immutable';
import type { UnknownAction } from 'redux';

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

export function preferencesReducer(
  state: PreferencesState = PreferencesState(),
  action: UnknownAction,
): PreferencesState {
  if (
    action.type === 'preferences/brandSelected' &&
    (action.payload === 'protrader' || action.payload === 'cryptofun')
  ) {
    return state.set('brand', action.payload);
  }

  return state;
}
