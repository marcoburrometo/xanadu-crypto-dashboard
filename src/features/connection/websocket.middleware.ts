import { isAction, type Middleware } from 'redux';
import {
  BinanceWebSocket,
  type SocketTransport,
} from '../../services/binance/BinanceWebSocket';
import { tickerReceived } from '../market/market.actions';
import { connectionStatusChanged } from './connection.actions';

export function createWebSocketMiddleware(
  socketFactory?: (url: string) => SocketTransport,
): Middleware {
  let service: BinanceWebSocket | null = null;

  return (store) => (next) => (action) => {
    const result = next(action);
    if (!isAction(action)) return result;

    if (action.type === 'connection/start' && !service) {
      store.dispatch(connectionStatusChanged('connecting'));
      service = new BinanceWebSocket({
        socketFactory,
        onOpen: () => store.dispatch(connectionStatusChanged('connected')),
        onTicker: (ticker) =>
          store.dispatch(tickerReceived(ticker, Date.now())),
        onError: (event) => {
          console.error('Binance WebSocket error', event);
          store.dispatch(connectionStatusChanged('disconnected'));
        },
        onClose: () => {
          service = null;
          store.dispatch(connectionStatusChanged('disconnected'));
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
      store.dispatch(connectionStatusChanged('disconnected'));
    }

    return result;
  };
}
