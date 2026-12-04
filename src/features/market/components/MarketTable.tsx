import { useMemo } from 'react';
import { useAppSelector } from '../../../app/hooks';
import { createSelectOrderedSymbols } from '../market.selectors';
import { MarketRow } from './MarketRow';
import styles from './MarketTable.module.scss';

export function MarketTable() {
  const selectOrderedSymbols = useMemo(createSelectOrderedSymbols, []);
  const symbols = useAppSelector(selectOrderedSymbols);

  return (
    <div
      className={styles.tableContainer}
      role="region"
      aria-label="Market table"
      tabIndex={0}
    >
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
  );
}
