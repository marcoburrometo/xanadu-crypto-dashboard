import type { List, Set } from 'immutable';
import type { RootState } from '../../app/store';

export const selectSymbols = (state: RootState) => state.market.symbols;

export const selectTicker = (state: RootState, symbol: string) =>
  state.market.tickers.get(symbol);

export function createSelectOrderedSymbols() {
  let previousSymbols: List<string> | undefined;
  let previousPins: Set<string> | undefined;
  let orderedSymbols: List<string>;

  return (state: RootState): List<string> => {
    const symbols = selectSymbols(state);
    const pins = state.preferences.pinnedSymbols;
    if (symbols === previousSymbols && pins === previousPins) {
      return orderedSymbols;
    }

    previousSymbols = symbols;
    previousPins = pins;
    orderedSymbols = symbols
      .filter((symbol) => pins.has(symbol))
      .concat(symbols.filter((symbol) => !pins.has(symbol)));
    return orderedSymbols;
  };
}
