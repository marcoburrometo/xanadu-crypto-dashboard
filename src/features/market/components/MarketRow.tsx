import { memo, useRef } from 'react';
import { useAppSelector } from '../../../app/hooks';
import { Tooltip } from '../../../components/Tooltip/Tooltip';
import {
  formatChange,
  formatFullVolume,
  formatPrice,
  formatPriceChange,
  formatVolume,
} from '../market.formatters';
import type { Ticker } from '../market.reducer';
import { selectTicker } from '../market.selectors';
import styles from './MarketTable.module.scss';

function getPriceFlashClass(
  ticker: Ticker | undefined,
  initialSequence?: number,
) {
  if (
    !ticker ||
    ticker.previousPrice === null ||
    ticker.updateSequence === initialSequence
  ) {
    return '';
  }

  if (ticker.price > ticker.previousPrice) return styles.priceUp;
  return styles.priceDown;
}

function getChangeClass(change: number | undefined) {
  if (change === undefined) return '';
  if (change > 0) return styles.positive;
  if (change < 0) return styles.negative;
  return '';
}

export const MarketRow = memo(function MarketRow({
  symbol,
}: {
  symbol: string;
}) {
  const ticker = useAppSelector((state) => selectTicker(state, symbol));
  // Ignore price changes that happened before this row mounted. so no flicker happens!
  const initialSequence = useRef(ticker?.updateSequence);
  const priceFlashClass = getPriceFlashClass(ticker, initialSequence.current);
  const asset = symbol.slice(0, -4);
  const change = ticker ? formatChange(ticker.change24h) : '—';
  const priceChange = ticker?.priceChange24h;
  const changeClass = getChangeClass(ticker?.change24h);

  return (
    <tr>
      <th scope="row">
        <span className={styles.asset}>{asset}</span>
        <span className={styles.quote}> / USDT</span>
      </th>
      {/* A new cell restarts the CSS animation on each price change. */}
      <td
        key={ticker?.updateSequence}
        className={`${styles.number} ${priceFlashClass}`}
      >
        {ticker ? formatPrice(ticker.price) : '—'}
      </td>
      <td className={`${styles.number} ${changeClass}`}>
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
