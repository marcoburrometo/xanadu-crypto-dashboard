import { memo } from 'react';
import { useAppSelector } from '../../../app/hooks';
import { Tooltip } from '../../../components/Tooltip/Tooltip';
import {
  formatChange,
  formatFullVolume,
  formatPrice,
  formatPriceChange,
  formatVolume,
} from '../market.formatters';
import { selectTicker } from '../market.selectors';
import styles from './MarketTable.module.scss';

export const MarketRow = memo(function MarketRow({
  symbol,
}: {
  symbol: string;
}) {
  const ticker = useAppSelector((state) => selectTicker(state, symbol));
  const asset = symbol.slice(0, -4);
  const change = ticker ? formatChange(ticker.change24h) : '—';
  const priceChange = ticker?.priceChange24h;

  return (
    <tr>
      <th scope="row">
        <span className={styles.asset}>{asset}</span>
        <span className={styles.quote}> / USDT</span>
      </th>
      <td className={styles.number}>
        {ticker ? formatPrice(ticker.price) : '—'}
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
        {priceChange != null ? (
          <Tooltip content={`${formatPriceChange(priceChange)} USDT`}>
            {change}
          </Tooltip>
        ) : (
          change
        )}
      </td>
      <td className={`${styles.number} ${styles.volume}`}>
        {ticker ? (
          <Tooltip content={`${formatFullVolume(ticker.volume24h)} USDT`}>
            {formatVolume(ticker.volume24h)}
          </Tooltip>
        ) : (
          '—'
        )}
      </td>
    </tr>
  );
});
