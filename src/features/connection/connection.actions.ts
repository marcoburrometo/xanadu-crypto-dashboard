import type { ConnectionStatus } from './connection.reducer';

export const startConnection = () => ({ type: 'connection/start' }) as const;
export const stopConnection = () => ({ type: 'connection/stop' }) as const;

export const connectionStatusChanged = (status: ConnectionStatus) =>
  ({ type: 'connection/statusChanged', payload: status }) as const;
