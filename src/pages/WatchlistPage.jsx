import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import { useAlerts, useWatchlistDetail } from '../hooks/useQueries';
import WatchlistTab from './profile/WatchlistTab';
import RateChartTab from './profile/RateChartTab';
import AlertsTab from './profile/AlertsTab';
import styles from '../styles/pages/SectionPage.module.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function WatchlistPage() {
  const { data: watchlist = [] } = useWatchlistDetail();
  const { data: alerts = [] } = useAlerts();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>관심종목</h1>
      <section className={styles.card}><WatchlistTab watchlist={watchlist} /></section>
      <section className={styles.card}><RateChartTab watchlist={watchlist} /></section>
      <section className={styles.card}><AlertsTab alerts={alerts} /></section>
    </div>
  );
}
