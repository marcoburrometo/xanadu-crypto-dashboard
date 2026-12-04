import { DashboardHeader } from './components/DashboardHeader/DashboardHeader';
import { MarketTable } from './features/market/components/MarketTable';
import styles from './App.module.scss';

export default function App() {
  return (
    <main className={styles.main}>
      <DashboardHeader />
      <MarketTable />
      <p className={styles.footnote}>Waiting for data is shown as —.</p>
    </main>
  );
}
