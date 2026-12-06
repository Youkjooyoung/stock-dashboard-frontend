import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import { usePortfolio, useStockPrices } from '../hooks/useQueries';
import PortfolioTab from './profile/PortfolioTab';
import AiTab from './profile/AiTab';
import PageState, { RouteLoading } from '../components/PageState';
import styles from '../styles/pages/SectionPage.module.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export default function PortfolioPage() {
  const { data: portfolio = [], isLoading, isError, error, refetch } = usePortfolio();
  const { data: stockPrices = [] } = useStockPrices();

  if (isLoading) return <RouteLoading label="포트폴리오를 불러오는 중입니다." />;
  if (isError) {
    return <PageState tone="error" title="포트폴리오를 불러오지 못했습니다" error={error} actionLabel="다시 시도" onAction={() => refetch()} />;
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>포트폴리오</h1>
      <section className={styles.card}><PortfolioTab portfolio={portfolio} stockPrices={stockPrices} /></section>
      <section className={styles.card}><AiTab portfolio={portfolio} stockPrices={stockPrices} /></section>
    </div>
  );
}
