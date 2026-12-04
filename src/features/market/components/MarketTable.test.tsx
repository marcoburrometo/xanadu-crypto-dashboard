// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { expect, it, vi } from 'vitest';
import { createAppStore } from '../../../app/store';
import { MarketTable } from './MarketTable';

it('pins and unpins a pair while retaining keyboard focus', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const store = createAppStore();

  act(() => {
    root.render(
      <Provider store={store}>
        <MarketTable />
      </Provider>,
    );
  });

  const button = container.querySelector<HTMLButtonElement>(
    'button[aria-label="Pin SOL/USDT"]',
  )!;
  button.focus();
  act(() => button.click());
  expect(container.querySelector('tbody tr')?.textContent).toContain('SOL');
  expect(button.getAttribute('aria-pressed')).toBe('true');
  expect(document.activeElement).toBe(button);

  act(() => button.click());
  expect(container.querySelector('tbody tr')?.textContent).toContain('BTC');
  expect(button.getAttribute('aria-pressed')).toBe('false');
  expect(document.activeElement).toBe(button);

  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});
