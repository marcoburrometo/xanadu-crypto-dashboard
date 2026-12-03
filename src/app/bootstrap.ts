import {
  startConnection,
  stopConnection,
} from '../features/connection/connection.actions';
import { createAppStore } from './store';

export const store = createAppStore();
store.dispatch(startConnection());

if (import.meta.hot) {
  import.meta.hot.dispose(() => store.dispatch(stopConnection()));
}
