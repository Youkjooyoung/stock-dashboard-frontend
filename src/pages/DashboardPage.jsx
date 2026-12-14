import { useState, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '../hooks/useToast';
import useRequireLogin from '../hooks/useRequireLogin';
import useStomp from '../hooks/useStomp';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, LineElement, PointElement, Title, Tooltip, Legend
} from 'chart.js';
import NewsSection from '../components/NewsSection';
import StockCharts from '../components/StockCharts';
import StockModal from '../components/StockModal';
import StockTable from '../components/StockTable';
import SignalSection from '../components/SignalSection';
import SummaryCards from '../components/SummaryCards';
import PageState from '../components/PageState';
import { SkeletonCards, SkeletonTable } from '../components/StockListSkeleton';
import { useStockPrices, useWatchlist, useToggleWatchlist, QUERY_KEYS } from '../hooks/useQueries';
import styles from '../styles/pages/DashboardPage.module.css';
import { formatBasDt, latestBasDt } from '../utils/marketStatus';
import { serverMessage } from '../api/axiosInstance';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);


export default function DashboardPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const requireLogin = useRequireLogin();

  const [tab, setTab]               = useState('all');
  const [search, setSearch]         = useState('');
  const [modal, setModal]           = useState(null);

  const {
    data: stocks = [],
    isLoading: stocksLoading,
    isError: stocksError,
    error: stocksLoadError,
    isFetching: stocksFetching,
    refetch: refetchStocks,
  } = useStockPrices();

  const { data: watchlist = [] } = useWatchlist();
  const toggleWatchMutation = useToggleWatchlist();

  const priceSocketOptions = useMemo(() => ({
    reconnectDelay: 5000,
    sockjsOptions: { transports: ['websocket'] },
    onMessage: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stocks });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.signals });
    },
  }), [queryClient]);

  useStomp('/topic/prices', priceSocketOptions);

  const toggleWatchlist = async (itemId) => {
    if (!requireLogin()) return;
    const isWatched = watchlist.includes(itemId);
    try {
      await toggleWatchMutation.mutateAsync({ itemId, isWatched });
    } catch (err) {
      // 로그인 만료는 axios 인터셉터가 로그인 화면으로 보낸다. 여기서는 서버 안내만 보여준다.
      showToast(serverMessage(err) || '관심종목 변경에 실패했습니다.', 'error');
    }
  };

  const openModal = (stock) => setModal(stock);

  return (
    <div>
      <section className={styles['dashboard-main']} aria-busy={stocksLoading || stocksFetching}>
        <div className={styles['dashboard-heading']}>
          <div>
            <p className={styles['dashboard-eyebrow']}>시장 개요</p>
            <h1>주식 시장 한눈에 보기</h1>
            <p className={styles['dashboard-description']}>
              관심 종목과 주요 지표를 한 화면에서 확인하십시오.
            </p>
          </div>
          {/* 시세는 실시간이 아니라 직전 거래일 종가다. 푸시마다 읽어 주지 않게 live 영역은 두지 않는다. */}
          <div className={styles['dashboard-sync']}>
            <span className={`${styles['sync-dot']} ${stocksFetching ? styles.fetching : ''}`} aria-hidden="true" />
            {stocks.length ? `${formatBasDt(latestBasDt(stocks))} 종가 기준` : '시세 대기 중'}
          </div>
        </div>

        {stocksLoading ? (
          <>
            <SkeletonCards />
            <div className={styles['dashboard-mid-row']}>
              <StockCharts stocks={[]} loading={true} />
              <div className={styles['dashboard-news-sticky']}>
                <NewsSection />
              </div>
            </div>
            <SkeletonTable />
          </>
        ) : stocksError ? (
          <PageState
            tone="error"
            title="시세 정보를 불러오지 못했습니다"
            description="네트워크 연결 또는 서버 상태를 확인한 뒤 다시 시도해 주십시오."
            error={stocksLoadError}
            actionLabel="다시 시도"
            onAction={() => refetchStocks()}
          />
        ) : stocks.length === 0 ? (
          <PageState
            title="표시할 시세가 아직 없습니다"
            description="데이터 수집이 끝난 뒤 자동으로 표시됩니다. 잠시 후 다시 확인해 주십시오."
            actionLabel="새로고침"
            onAction={() => refetchStocks()}
          />
        ) : (
          <>
            <SummaryCards stocks={stocks} />

            <div className={styles['dashboard-mid-row']}>
              <StockCharts stocks={stocks} loading={false} />
              <div className={styles['dashboard-news-sticky']}>
                <NewsSection />
              </div>
            </div>

            {/* 시그널은 종목 일부만 담으니 열 때는 목록의 시세(시가·고가 등)를 넘긴다 */}
            <SignalSection onSelect={(s) => openModal(stocks.find(x => x.itemId === s.itemId) ?? s)} />

            <StockTable
              stocks={stocks}
              watchlist={watchlist}
              tab={tab}
              search={search}
              onTabChange={setTab}
              onSearchChange={setSearch}
              onRowClick={openModal}
              onToggleWatch={toggleWatchlist}
            />
          </>
        )}
      </section>

      <StockModal
        stock={modal}
        onClose={() => setModal(null)}
      />
    </div>
  );
}
