import type { ConnectionStatus } from './connection.reducer';

export const startConnection = () => ({ type: 'connection/start' }) as const;
export const stopConnection = () => ({ type: 'connection/stop' }) as const;

export const connectionStatusChanged = (
  status: ConnectionStatus,
  retryCount?: number,
) =>
  ({
    type: 'connection/statusChanged',
    payload: { status, retryCount },
  }) as const;

export type ConnectionAction = ReturnType<
  | typeof startConnection
  | typeof stopConnection
  | typeof connectionStatusChanged
>;
