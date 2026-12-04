import {
  startConnection,
  stopConnection,
} from '../features/connection/connection.actions';
import { getBrowserStorage } from '../services/storage/preferences.storage';
import { createAppStore } from './store';
import { syncTheme } from './theme';

export const store = createAppStore(undefined, getBrowserStorage());
const stopThemeSync =
  typeof document === 'undefined'
    ? undefined
    : syncTheme(store, document.documentElement);
store.dispatch(startConnection());

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    stopThemeSync?.();
    store.dispatch(stopConnection());
  });
}
