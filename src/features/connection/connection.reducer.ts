import { Record } from 'immutable';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export const ConnectionState = Record({
  status: 'connecting' as ConnectionStatus,
  retryCount: 0,
  lastMessageAt: null as number | null,
});

export type ConnectionState = ReturnType<typeof ConnectionState>;

export function connectionReducer(
  state: ConnectionState = ConnectionState(),
): ConnectionState {
  return state;
}
