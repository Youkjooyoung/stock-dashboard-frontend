import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import { usePortfolio, useStockPrices } from '../hooks/useQueries';
import PortfolioTab from './profile/PortfolioTab';
import AiTab from './profile/AiTab';
import styles from '../styles/pages/SectionPage.module.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export default function PortfolioPage() {
  const { data: portfolio = [] } = usePortfolio();
  const { data: stockPrices = [] } = useStockPrices();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>포트폴리오</h1>
      <section className={styles.card}><PortfolioTab portfolio={portfolio} stockPrices={stockPrices} /></section>
      <section className={styles.card}><AiTab portfolio={portfolio} stockPrices={stockPrices} /></section>
    </div>
  );
}
