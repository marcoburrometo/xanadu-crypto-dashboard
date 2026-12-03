import { Record } from 'immutable';
import type { UnknownAction } from 'redux';
import { isTickerReceived } from '../market/market.actions';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export const ConnectionState = Record({
  status: 'disconnected' as ConnectionStatus,
  retryCount: 0,
  lastMessageAt: null as number | null,
});

export type ConnectionState = ReturnType<typeof ConnectionState>;

export function connectionReducer(
  state: ConnectionState = ConnectionState(),
  action: UnknownAction,
): ConnectionState {
  if (
    action.type === 'connection/statusChanged' &&
    (action.payload === 'connecting' ||
      action.payload === 'connected' ||
      action.payload === 'disconnected')
  ) {
    return state.set('status', action.payload);
  }
  if (isTickerReceived(action)) {
    return state.set('lastMessageAt', action.payload.receivedAt);
  }
  return state;
}
