import {
  startConnection,
  stopConnection,
} from '../features/connection/connection.actions';
import { getBrowserStorage } from '../services/storage/preferences.storage';
import { createAppStore } from './store';

export const store = createAppStore(undefined, getBrowserStorage());
store.dispatch(startConnection());

if (import.meta.hot) {
  import.meta.hot.dispose(() => store.dispatch(stopConnection()));
}
