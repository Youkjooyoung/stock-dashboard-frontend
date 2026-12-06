import { useState } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import { useAlerts, useWatchlistDetail } from '../hooks/useQueries';
import WatchlistTab from './profile/WatchlistTab';
import RateChartTab from './profile/RateChartTab';
import AlertsTab from './profile/AlertsTab';
import PageState, { RouteLoading } from '../components/PageState';
import StockModal from '../components/StockModal';
import styles from '../styles/pages/SectionPage.module.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function WatchlistPage() {
  const { data: watchlist = [], isLoading, isError, error, refetch } = useWatchlistDetail();
  const { data: alerts = [] } = useAlerts();
  const [selected, setSelected] = useState(null);

  if (isLoading) return <RouteLoading label="관심종목을 불러오는 중입니다." />;
  if (isError) {
    return <PageState tone="error" title="관심종목을 불러오지 못했습니다" error={error} actionLabel="다시 시도" onAction={() => refetch()} />;
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>관심종목</h1>
      <section className={styles.card}><WatchlistTab watchlist={watchlist} onSelect={setSelected} /></section>
      <section className={styles.card}><RateChartTab watchlist={watchlist} /></section>
      <section className={styles.card}><AlertsTab alerts={alerts} /></section>
      <StockModal stock={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
