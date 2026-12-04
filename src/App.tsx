import { memo } from 'react';
import { useAppSelector } from './app/hooks';
import {
  selectSymbols,
  selectTicker,
} from './features/market/market.selectors';
import styles from './App.module.scss';

const priceFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 8,
});
const changeFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});

const MarketRow = memo(function MarketRow({ symbol }: { symbol: string }) {
  const ticker = useAppSelector((state) => selectTicker(state, symbol));
  const asset = symbol.slice(0, -4);

  return (
    <tr>
      <th scope="row">
        <span className={styles.asset}>{asset}</span>
        <span className={styles.quote}> / USDT</span>
      </th>
      <td className={styles.number}>
        {ticker ? priceFormat.format(ticker.price) : '—'}
      </td>
      <td
        className={`${styles.number} ${
          ticker && ticker.change24h > 0
            ? styles.positive
            : ticker && ticker.change24h < 0
              ? styles.negative
              : ''
        }`}
      >
        {ticker ? `${changeFormat.format(ticker.change24h)}%` : '—'}
      </td>
      <td className={`${styles.number} ${styles.volume}`}>
        {ticker ? priceFormat.format(ticker.volume24h) : '—'}
      </td>
    </tr>
  );
});

const statusLabels = {
  connecting: 'Connecting',
  connected: 'Connected',
  disconnected: 'Disconnected',
} as const;

export default function App() {
  const symbols = useAppSelector(selectSymbols);
  const status = useAppSelector((state) => state.connection.status);

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div>
          <h1>Crypto markets</h1>
          <p>Binance spot prices · USDT pairs</p>
        </div>
        <p className={styles.status} role="status">
          <span
            className={`${styles.dot} ${styles[status]}`}
            aria-hidden="true"
          />
          {statusLabels[status]}
        </p>
      </header>

      {status === 'disconnected' && (
        <p className={styles.notice}>
          Prices may be out of date. Refresh the page to connect again.
        </p>
      )}

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <caption className={styles.caption}>
            Current prices and 24-hour market changes
          </caption>
          <thead>
            <tr>
              <th scope="col">Pair</th>
              <th scope="col" className={styles.number}>
                Price (USDT)
              </th>
              <th scope="col" className={styles.number}>
                24h change
              </th>
              <th scope="col" className={`${styles.number} ${styles.volume}`}>
                24h volume (USDT)
              </th>
            </tr>
          </thead>
          <tbody>
            {symbols.map((symbol) => (
              <MarketRow key={symbol} symbol={symbol} />
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.footnote}>Waiting for data is shown as —.</p>
    </main>
  );
}
