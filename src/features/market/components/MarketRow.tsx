import { memo, useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Tooltip } from '../../../components/Tooltip/Tooltip';
import { pinToggled } from '../../preferences/preferences.reducer';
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
  const dispatch = useAppDispatch();
  const ticker = useAppSelector((state) => selectTicker(state, symbol));
  const pinned = useAppSelector((state) =>
    state.preferences.pinnedSymbols.has(symbol),
  );
  const pinRef = useRef<HTMLButtonElement>(null);
  const restorePinFocus = useRef(false);
  useEffect(() => {
    if (restorePinFocus.current) {
      pinRef.current?.focus();
      restorePinFocus.current = false;
    }
  }, [pinned]);
  // Ignore price changes that happened before this row mounted. so no flicker happens!
  const initialSequence = useRef(ticker?.updateSequence);
  const priceFlashClass = getPriceFlashClass(ticker, initialSequence.current);
  const asset = symbol.slice(0, -4);

  return (
    <tr>
      <th scope="row">
        <div className={styles.pair}>
          <button
            ref={pinRef}
            type="button"
            className={styles.pin}
            aria-label={`Pin ${asset}/USDT`}
            aria-pressed={pinned}
            title={`${pinned ? 'Unpin' : 'Pin'} ${asset}/USDT`}
            onClick={(event) => {
              restorePinFocus.current =
                document.activeElement === event.currentTarget;
              dispatch(pinToggled(symbol));
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m12 3 2.8 5.7 6.3.9-4.5 4.4 1.1 6.2-5.7-3-5.7 3 1.1-6.2-4.5-4.4 6.3-.9z" />
            </svg>
          </button>
          <span>
            <span className={styles.asset}>{asset}</span>
            <span className={styles.quote}>
              <span className={styles.separator}> / </span>USDT
            </span>
          </span>
        </div>
      </th>
      {ticker ? (
        <>
          {/* A new cell restarts the CSS animation on each price change. */}
          <td
            key={ticker.updateSequence}
            className={`${styles.number} ${priceFlashClass}`}
          >
            {formatPrice(ticker.price)}
          </td>
          <td
            className={`${styles.number} ${getChangeClass(ticker.change24h)}`}
          >
            {ticker.priceChange24h != null ? (
              <Tooltip
                content={`${formatPriceChange(ticker.priceChange24h)} USDT`}
              >
                {formatChange(ticker.change24h)}
              </Tooltip>
            ) : (
              formatChange(ticker.change24h)
            )}
          </td>
          <td className={`${styles.number} ${styles.volume}`}>
            <Tooltip content={`${formatFullVolume(ticker.volume24h)} USDT`}>
              {formatVolume(ticker.volume24h)}
            </Tooltip>
          </td>
        </>
      ) : (
        <>
          <td className={styles.number}>
            <span className={styles.visuallyHidden}>Waiting for price</span>
            <span aria-hidden="true" className={styles.skeletonPrice} />
          </td>
          <td className={styles.number}>
            <span className={styles.visuallyHidden}>
              Waiting for 24h change
            </span>
            <span aria-hidden="true" className={styles.skeletonChange} />
          </td>
          <td className={`${styles.number} ${styles.volume}`}>
            <span className={styles.visuallyHidden}>
              Waiting for 24h volume
            </span>
            <span aria-hidden="true" className={styles.skeletonVolume} />
          </td>
        </>
      )}
    </tr>
  );
});
