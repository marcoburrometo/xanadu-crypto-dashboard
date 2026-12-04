import { isAction, type Dispatch, type Middleware } from 'redux';
import type { AppAction, RootState } from '../../app/store';
import {
  BinanceWebSocket,
  type SocketTransport,
} from '../../services/binance/BinanceWebSocket';
import { tickerReceived } from '../market/market.actions';
import { connectionStatusChanged } from './connection.actions';

export function createWebSocketMiddleware(
  socketFactory?: (url: string) => SocketTransport,
): Middleware<object, RootState, Dispatch<AppAction>> {
  let service: BinanceWebSocket | null = null;

  return (store) => (next) => (action) => {
    const result = next(action);
    if (!isAction(action)) return result;

    if (action.type === 'connection/start' && !service) {
      store.dispatch(connectionStatusChanged('connecting'));
      service = new BinanceWebSocket({
        socketFactory,
        onConnecting: () =>
          store.dispatch(connectionStatusChanged('connecting')),
        onOpen: () => store.dispatch(connectionStatusChanged('connected', 0)),
        onTicker: (ticker) =>
          store.dispatch(tickerReceived(ticker, Date.now())),
        onRetry: (retryCount, delayMs) =>
          store.dispatch(
            connectionStatusChanged(
              delayMs === null ? 'offline' : 'retrying',
              retryCount,
            ),
          ),
        onError: (event) => {
          console.error('Binance WebSocket error', event);
        },
      });

      try {
        service.connect();
      } catch (error) {
        service = null;
        console.error('Unable to start Binance WebSocket', error);
        store.dispatch(connectionStatusChanged('disconnected'));
      }
    }

    if (action.type === 'connection/stop') {
      service?.dispose();
      service = null;
      store.dispatch(connectionStatusChanged('disconnected', 0));
    }

    return result;
  };
}
