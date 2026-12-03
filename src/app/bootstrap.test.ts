import { afterEach, expect, it, vi } from 'vitest';
import {
  startConnection,
  stopConnection,
} from '../features/connection/connection.actions';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('starts one connection when the app is bootstrapped', async () => {
  const socket = {
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    close: vi.fn(),
  };
  const WebSocketMock = vi.fn(function () {
    return socket;
  });
  vi.stubGlobal('WebSocket', WebSocketMock);

  const { store } = await import('./bootstrap');
  expect(WebSocketMock).toHaveBeenCalledOnce();
  expect(store.getState().connection.status).toBe('connecting');

  store.dispatch(startConnection());
  expect(WebSocketMock).toHaveBeenCalledOnce();
  store.dispatch(stopConnection());
  expect(socket.close).toHaveBeenCalledOnce();
});
