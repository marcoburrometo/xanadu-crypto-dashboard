import type { RootState } from '../../app/store';

export const selectSymbols = (state: RootState) => state.market.symbols;

export const selectTicker = (state: RootState, symbol: string) =>
  state.market.tickers.get(symbol);
