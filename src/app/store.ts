import { combineReducers, legacy_createStore } from 'redux';
import { connectionReducer } from '../features/connection/connection.reducer';
import { marketReducer } from '../features/market/market.reducer';
import { preferencesReducer } from '../features/preferences/preferences.reducer';

const rootReducer = combineReducers({
  market: marketReducer,
  connection: connectionReducer,
  preferences: preferencesReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function createAppStore() {
  return legacy_createStore(rootReducer);
}

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
