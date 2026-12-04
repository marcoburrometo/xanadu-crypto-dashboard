import { useAppSelector } from '../../app/hooks';
import { selectConnectionStatus } from '../../features/connection/connection.selectors';
import { BrandSwitcher } from '../BrandSwitcher/BrandSwitcher';
import styles from './DashboardHeader.module.scss';

const statusLabels = {
  connecting: 'Connecting',
  connected: 'Connected',
  retrying: 'Retrying',
  offline: 'Offline',
  disconnected: 'Disconnected',
} as const;

export function DashboardHeader() {
  const status = useAppSelector(selectConnectionStatus);

  return (
    <>
      <header className={styles.header}>
        <div>
          <h1>Crypto markets</h1>
          <p>Binance spot prices · USDT pairs</p>
        </div>
        <div className={styles.controls}>
          <p className={styles.status} role="status">
            <span
              className={`${styles.dot} ${styles[status]}`}
              aria-hidden="true"
            />
            {statusLabels[status]}
          </p>
          <BrandSwitcher />
        </div>
      </header>

      {status === 'disconnected' && (
        <p className={styles.notice}>
          Prices may be out of date. Refresh the page to connect again.
        </p>
      )}
      {status === 'retrying' && (
        <p className={styles.notice}>
          Prices may be out of date. Reconnecting automatically…
        </p>
      )}
      {status === 'offline' && (
        <p className={styles.notice}>
          Your device appears offline. Prices may be out of date; reconnection
          will resume when you are online.
        </p>
      )}
    </>
  );
}
