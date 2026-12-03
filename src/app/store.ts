import { applyMiddleware, combineReducers, legacy_createStore } from 'redux';
import { connectionReducer } from '../features/connection/connection.reducer';
import { createWebSocketMiddleware } from '../features/connection/websocket.middleware';
import { marketReducer } from '../features/market/market.reducer';
import { preferencesReducer } from '../features/preferences/preferences.reducer';
import type { SocketTransport } from '../services/binance/BinanceWebSocket';

const rootReducer = combineReducers({
  market: marketReducer,
  connection: connectionReducer,
  preferences: preferencesReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function createAppStore(
  socketFactory?: (url: string) => SocketTransport,
) {
  // Redux exposes createStore under this alias without the deprecation warning.
  return legacy_createStore(
    rootReducer,
    applyMiddleware(createWebSocketMiddleware(socketFactory)),
  );
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
