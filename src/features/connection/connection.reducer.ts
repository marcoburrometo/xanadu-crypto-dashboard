import { Record } from 'immutable';
import type { UnknownAction } from 'redux';
import { isTickerReceived } from '../market/market.actions';

export type ConnectionStatus =
  'connecting' | 'connected' | 'retrying' | 'offline' | 'disconnected';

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
    typeof action.payload === 'object' &&
    action.payload !== null &&
    'status' in action.payload &&
    (action.payload.status === 'connecting' ||
      action.payload.status === 'connected' ||
      action.payload.status === 'retrying' ||
      action.payload.status === 'offline' ||
      action.payload.status === 'disconnected')
  ) {
    const nextState = state.set('status', action.payload.status);
    return 'retryCount' in action.payload &&
      typeof action.payload.retryCount === 'number' &&
      Number.isSafeInteger(action.payload.retryCount) &&
      action.payload.retryCount >= 0
      ? nextState.set('retryCount', action.payload.retryCount)
      : nextState;
  }
  if (isTickerReceived(action)) {
    return state.set('lastMessageAt', action.payload.receivedAt);
  }
  return state;
}
