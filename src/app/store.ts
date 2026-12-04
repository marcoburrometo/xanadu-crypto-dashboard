import { applyMiddleware, combineReducers, legacy_createStore } from 'redux';
import { Set } from 'immutable';
import type { ConnectionAction } from '../features/connection/connection.actions';
import { connectionReducer } from '../features/connection/connection.reducer';
import { createWebSocketMiddleware } from '../features/connection/websocket.middleware';
import type { TickerReceivedAction } from '../features/market/market.actions';
import { marketReducer } from '../features/market/market.reducer';
import {
  preferencesReducer,
  type BrandSelectedAction,
  type PinToggledAction,
  PreferencesState,
} from '../features/preferences/preferences.reducer';
import type { SocketTransport } from '../services/binance/BinanceWebSocket';
import {
  readPreferences,
  savePreferences,
  type PreferencesStorage,
} from '../services/storage/preferences.storage';

const rootReducer = combineReducers({
  market: marketReducer,
  connection: connectionReducer,
  preferences: preferencesReducer,
});

export type RootState = ReturnType<typeof rootReducer>;
export type AppAction =
  | ConnectionAction
  | TickerReceivedAction
  | BrandSelectedAction
  | PinToggledAction;

export function createAppStore(
  socketFactory?: (url: string) => SocketTransport,
  storage?: PreferencesStorage,
) {
  const initialState = rootReducer(undefined, { type: '@@app/init' });
  if (storage) {
    const saved = readPreferences(storage);
    initialState.preferences = PreferencesState({
      pinnedSymbols: Set(saved.pinnedSymbols),
      ...(saved.brand === undefined ? {} : { brand: saved.brand }),
    });
  }

  // Redux exposes createStore under this alias without the deprecation warning.
  const store = legacy_createStore<RootState, AppAction>(
    rootReducer,
    initialState,
    applyMiddleware(createWebSocketMiddleware(socketFactory)),
  );

  if (storage) {
    let preferences = store.getState().preferences;
    store.subscribe(() => {
      const current = store.getState().preferences;
      if (current === preferences) return;
      preferences = current;
      savePreferences(storage, current.pinnedSymbols.toArray(), current.brand);
    });
  }

  return store;
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
