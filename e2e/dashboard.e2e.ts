import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';

async function mockBinance(page: Page) {
  const sockets: WebSocketRoute[] = [];
  await page.routeWebSocket(
    /^wss:\/\/stream\.binance\.com:9443\/stream\?/,
    (socket) => {
      sockets.push(socket);
    },
  );
  return sockets;
}

function sendTicker(socket: WebSocketRoute, symbol: string, price: string) {
  socket.send(
    JSON.stringify({
      stream: `${symbol.toLowerCase()}@ticker`,
      data: {
        e: '24hrTicker',
        E: 1000,
        s: symbol,
        c: price,
        p: '2.5',
        P: '2.50',
        q: '1200000',
      },
    }),
  );
}

function rowFor(page: Page, asset: string) {
  return page.getByRole('row').filter({
    has: page.getByRole('button', { name: `Pin ${asset}/USDT` }),
  });
}

test('shows waiting cells until tickers arrive and flashes price changes', async ({
  page,
}) => {
  const sockets = await mockBinance(page);
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Connected');
  await expect.poll(() => sockets.length).toBe(1);

  const btc = rowFor(page, 'BTC');
  const eth = rowFor(page, 'ETH');
  await expect(btc.getByText('Waiting for price')).toBeAttached();
  await expect(eth.getByText('Waiting for price')).toBeAttached();

  sendTicker(sockets[0], 'BTCUSDT', '100.00');
  await expect(btc.getByRole('cell').nth(0)).toHaveText('100.00');
  await expect(btc.getByRole('cell').nth(1)).toHaveText('+2.50%', {
    useInnerText: true,
  });
  await expect(btc.getByRole('cell').nth(2)).toHaveText('1.2M', {
    useInnerText: true,
  });
  await btc.getByRole('cell').nth(1).locator('[tabindex="0"]').focus();
  await expect(btc.getByRole('tooltip')).toBeVisible();
  await expect(btc.getByRole('tooltip')).toHaveText('+2.50 USDT');
  await expect(eth.getByText('Waiting for price')).toBeAttached();

  sendTicker(sockets[0], 'BTCUSDT', '101.00');
  const price = btc.getByRole('cell').nth(0);
  await expect(price).toHaveText('101.00');
  await expect(price).toHaveCSS('animation-duration', '0.3s');
  await expect(price).toHaveClass(/priceUp/);

  sendTicker(sockets[0], 'BTCUSDT', '99.00');
  await expect(price).toHaveText('99.00');
  await expect(price).toHaveClass(/priceDown/);
});

test('persists pins and theme without reconnecting or remounting', async ({
  page,
}) => {
  const sockets = await mockBinance(page);
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Connected');
  await expect.poll(() => sockets.length).toBe(1);
  sendTicker(sockets[0], 'BTCUSDT', '100.00');
  await expect(rowFor(page, 'BTC').getByRole('cell').first()).toHaveText(
    '100.00',
  );

  const table = page.getByRole('table');
  await table.evaluate((element) => {
    element.dataset.e2eIdentity = 'original';
  });
  const pin = page.getByRole('button', { name: 'Pin SOL/USDT' });
  await pin.focus();
  await page.keyboard.press('Space');
  await expect(pin).toBeFocused();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('tbody tr').first()).toContainText('SOL');

  const themeSwitch = page.getByRole('switch', {
    name: 'CryptoFun light theme',
  });
  await themeSwitch.focus();
  await page.keyboard.press('Space');
  await expect(themeSwitch).toBeFocused();
  await expect(themeSwitch).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cryptofun');
  await expect(table).toHaveAttribute('data-e2e-identity', 'original');
  await expect(rowFor(page, 'BTC').getByRole('cell').first()).toHaveText(
    '100.00',
  );
  expect(sockets).toHaveLength(1);

  await page.reload();
  await expect(page.getByRole('status')).toHaveText('Connected');
  await expect.poll(() => sockets.length).toBe(2);
  await expect(themeSwitch).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cryptofun');
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('tbody tr').first()).toContainText('SOL');
});

test('retains the last price and reconnects after a socket closes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.9;
  });
  const sockets = await mockBinance(page);
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Connected');
  await expect.poll(() => sockets.length).toBe(1);

  const price = rowFor(page, 'BTC').getByRole('cell').first();
  sendTicker(sockets[0], 'BTCUSDT', '100.00');
  await expect(price).toHaveText('100.00');
  sockets[0].close();
  await expect(page.getByRole('status')).toHaveText('Retrying');
  await expect(price).toHaveText('100.00');

  await expect.poll(() => sockets.length).toBe(2);
  await expect(page.getByRole('status')).toHaveText('Connected');
  sendTicker(sockets[1], 'BTCUSDT', '101.00');
  await expect(price).toHaveText('101.00');
});

test('keeps waiting cells usable on a compact screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const sockets = await mockBinance(page);
  const tableFits = () =>
    page.evaluate(
      () =>
        document.querySelector('table')!.scrollWidth <=
        document.querySelector('table')!.parentElement!.clientWidth,
    );
  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Connected');
  await expect(
    rowFor(page, 'BTC').getByText('Waiting for price'),
  ).toBeAttached();
  await expect(
    page.getByRole('columnheader', { name: '24h volume (USDT)' }),
  ).toBeHidden();
  expect(await tableFits()).toBe(true);

  await expect.poll(() => sockets.length).toBe(1);
  sendTicker(sockets[0], 'BTCUSDT', '51273.11');
  await expect(rowFor(page, 'BTC').getByRole('cell').first()).toHaveText(
    '51,273.11',
  );
  expect(await tableFits()).toBe(true);

  await page.setViewportSize({ width: 320, height: 800 });
  expect(await tableFits()).toBe(true);
  const pin = page.getByRole('button', { name: 'Pin BTC/USDT' });
  const switcher = page.getByRole('switch', { name: 'CryptoFun light theme' });
  for (const control of [pin, switcher]) {
    const box = await control.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await switcher.click();
  await expect(switcher).toHaveAttribute('aria-checked', 'true');
  expect(sockets).toHaveLength(1);

  await page.addStyleTag({ content: 'table { letter-spacing: 0.05em; }' });
  sendTicker(sockets[0], 'BTCUSDT', '123456789012345');
  await expect(rowFor(page, 'BTC').getByRole('cell').first()).toHaveText(
    '123,456,789,012,345.00',
  );
  const container = page.getByRole('region', { name: 'Market table' });
  await expect(container).toHaveCSS('overflow-x', 'auto');
  await container.focus();
  await page.keyboard.press('ArrowRight');
  await expect
    .poll(() => container.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
});
