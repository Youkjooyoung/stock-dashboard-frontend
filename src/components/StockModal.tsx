import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import StockChat from './StockChat';
import AiAnalysis from './AiAnalysis';
import StockOverview from './StockOverview';
import StockPriceChart from './StockPriceChart';
import { useStockDetail, useStockNews, useCollectTickerHistory } from '../hooks/useQueries';
import useAuthStore from '../store/authStore';
import { serverMessage } from '../api/axiosInstance';
import { useToast } from '../hooks/useToast';
import { SkeletonNews } from './StockModalSkeleton';
import { toYYYYMMDD, formatNewsDate } from '../utils/dateUtils';
import { formatBasDt } from '../utils/marketStatus';
import type { StockPrice } from '../types';
import styles from '../styles/components/StockModal.module.css';
import useDialog from '../hooks/useDialog';
import useRequireLogin from '../hooks/useRequireLogin';

type Tab = 'overview' | 'chart' | 'news' | 'ai' | 'chat';
// 서버 뉴스 검색 결과(네이버 뉴스 API 필드)
interface NewsItem { title: string; description: string; link: string; originallink?: string; pubDate: string }

const PERIODS = ['일', '주', '월'];
const AUTO_COLLECT_MIN_DAYS = 200; // 1년 영업일(약 245일)보다 적으면 자동 수집
const COLLECT_RANGES = [
  { label: '1년',  months: 12 },
  { label: '3년',  months: 36 },
  { label: '5년',  months: 60 },
  { label: '최대', months: 240 },
];

// member: 회원 API(/ai, /chat)를 써서 비회원은 탭을 열지 않고 로그인 안내를 띄운다
const TABS: { key: Tab; label: string; member?: boolean }[] = [
  { key: 'overview', label: '개요' },
  { key: 'chart',    label: '차트' },
  { key: 'news',     label: '뉴스' },
  { key: 'ai',       label: 'AI 분석', member: true },
  { key: 'chat',     label: '토론', member: true },
];

const modalVariants: Variants = {
  hidden:  { opacity: 0, scale: 0.97, y: 8 },
  visible: {
    opacity: 1, scale: 1, y: 0,
    transition: { duration: 0.2, ease: [0.2, 0, 0.1, 1] }
  },
  exit:    { opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.15 } }
};

const backdropVariants: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.15 } },
  exit:    { opacity: 0, transition: { duration: 0.15 } }
};

const IconClose = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

const IconDownload = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M5 21h14" />
  </svg>
);

export default function StockModal({ stock, onClose }: { stock: StockPrice | null; onClose: () => void }) {
  const [chartType, setChartType] = useState<'candle' | 'line'>('candle');
  const [period, setPeriod] = useState('일');
  const [collectOpen, setCollectOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  // 모달은 닫혀도 마운트돼 있어서, 다른 종목을 열면 탭·기간을 처음 상태로 돌린다.
  const [prevTicker, setPrevTicker] = useState(stock?.srtnCd);
  if (stock && stock.srtnCd !== prevTicker) {
    setPrevTicker(stock.srtnCd);
    setActiveTab('overview');
    setPeriod('일');
    setChartType('candle');
  }
  const requireLogin = useRequireLogin();
  const tabGroupRef = useRef<HTMLDivElement>(null);
  const modalBodyRef = useRef<HTMLDivElement>(null);

  const { data: detailData = [], isLoading: chartLoading, error: chartError } = useStockDetail(stock?.srtnCd);
  const { data: news = [], isLoading: newsLoading, error: newsError } = useStockNews(stock?.itmsNm);

  // 열리면 닫기 버튼에 포커스, Esc·포커스 가두기·포커스 복귀·스크롤 잠금은 useDialog 가 맡는다.
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const boxRef = useDialog(!!stock, onClose, closeBtnRef);

  useLayoutEffect(() => {
    const el = modalBodyRef.current;
    if (!el) return;
    el.scrollTop = 0;
  }, [stock?.srtnCd, activeTab]);

  const collectMutation = useCollectTickerHistory(stock?.srtnCd);

  // 과거 시세 수집은 공공데이터 호출 한도를 쓰므로 서버가 관리자에게만 허용한다.
  // 관리자가 차트를 처음 열었는데 1년치가 안 되면 1년치를 자동으로 모은다(종목마다 한 번).
  const isAdmin = useAuthStore(s => s.role) === 'ADMIN';
  const autoCollected = useRef(new Set<string>());
  const ticker = stock?.srtnCd;
  const { mutate: collect } = collectMutation;
  const { showToast } = useToast();
  const collectFailed = useCallback((err: unknown) => showToast(serverMessage(err) || '과거 시세를 수집하지 못했습니다.', 'error'), [showToast]);
  useEffect(() => {
    if (!isAdmin || activeTab !== 'chart' || chartLoading || !ticker) return;
    if (detailData.length >= AUTO_COLLECT_MIN_DAYS || autoCollected.current.has(ticker)) return;
    autoCollected.current.add(ticker);
    const end = new Date();
    const start = new Date();
    start.setFullYear(start.getFullYear() - 1);
    collect({ startDate: toYYYYMMDD(start), endDate: toYYYYMMDD(end) }, { onError: collectFailed });
  }, [isAdmin, activeTab, chartLoading, ticker, detailData.length, collect, collectFailed]);

  function handleCollect(months: number) {
    const end = new Date();
    const start = new Date();
    start.setMonth(start.getMonth() - months);
    collectMutation.mutate(
      { startDate: toYYYYMMDD(start), endDate: toYYYYMMDD(end) },
      { onSuccess: () => setCollectOpen(false), onError: collectFailed }
    );
  }

  if (!stock) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        className={styles['modal-overlay']}
        onClick={onClose}
        variants={backdropVariants}
        initial="hidden"
        animate="visible"
        exit="exit">

        <motion.div
          ref={boxRef}
          className={styles['modal-box']}
          role="dialog"
          aria-modal="true"
          aria-label={stock.itmsNm}
          onClick={e => e.stopPropagation()}
          variants={modalVariants}
          initial="hidden"
          animate="visible"
          exit="exit">

          {/* 헤더 (항상 상단 고정) */}
          <div className={styles['modal-header']}>
            <div className={styles['modal-title-block']}>
              <h2 className={styles['modal-stock-name']}>{stock.itmsNm}</h2>
              <div className={styles['modal-stock-meta']}>
                <span className={styles['modal-stock-code']}>{stock.srtnCd}</span>
                <span className={styles['modal-stock-sep']}>·</span>
                <span className="market-badge">{stock.mrktCtg || 'KOSPI'}</span>
                <span className={styles['modal-stock-sep']}>·</span>
                <span className={styles['modal-stock-date']}>{formatBasDt(stock.basDt)} 종가</span>
              </div>
            </div>
            <button
              ref={closeBtnRef}
              className={styles['modal-close']}
              onClick={onClose}
              aria-label="닫기">
              <IconClose />
            </button>
          </div>

          {/* 탭 바 (헤더 아래 고정) */}
          <div className={styles['modal-tabs']} role="tablist">
            {TABS.map(t => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={activeTab === t.key}
                className={`${styles['modal-tab']} ${activeTab === t.key ? styles.active : ''}`}
                onClick={() => { if (!t.member || requireLogin()) setActiveTab(t.key); }}>
                {t.label}
              </button>
            ))}
          </div>

          {/* 본문 (탭별 스크롤 가능) */}
          <div className={styles['modal-body']} ref={modalBodyRef}>

            {/* 개요 탭 */}
            {activeTab === 'overview' && (
              <StockOverview stock={stock} />
            )}

            {/* 차트 탭 */}
            {activeTab === 'chart' && (
              <div className={styles['modal-chart-wrap']}>
                <div className={styles['modal-chart-header']}>
                  <div className={styles['modal-section-title']}>
                    종가 추이
                    <span className={styles['modal-data-count']}>({detailData.length}일)</span>
                  </div>
                  <div className={styles['modal-chart-controls']}>
                    {isAdmin && (
                        <div className={styles['collect-wrap']}>
                        <button
                          className={styles['btn-collect']}
                          onClick={() => setCollectOpen(v => !v)}
                          disabled={collectMutation.isPending}>
                          <IconDownload />
                          {collectMutation.isPending ? '수집 중' : '과거 데이터'}
                        </button>
                        <AnimatePresence>
                          {collectOpen && (
                            <motion.div
                              className={styles['collect-dropdown']}
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.12 }}>
                              {COLLECT_RANGES.map(r => (
                                <button
                                  key={r.label}
                                  className={styles['collect-option']}
                                  onClick={() => handleCollect(r.months)}>
                                  {r.label}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    <div className={styles['modal-chart-tab-group']} ref={tabGroupRef}>
                      {PERIODS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={period === p}
                          className={`${styles['modal-chart-tab']} ${period === p ? styles.active : ''}`}
                          onClick={() => setPeriod(p)}>
                          {p}
                        </button>
                      ))}
                    </div>

                    <div className={styles['modal-chart-tab-group']}>
                      <button
                        type="button"
                        aria-pressed={chartType === 'candle'}
                        className={`${styles['modal-chart-tab']} ${chartType === 'candle' ? styles.active : ''}`}
                        onClick={() => setChartType('candle')}>
                        캔들
                      </button>
                      <button
                        type="button"
                        aria-pressed={chartType === 'line'}
                        className={`${styles['modal-chart-tab']} ${chartType === 'line' ? styles.active : ''}`}
                        onClick={() => setChartType('line')}>
                        라인
                      </button>
                    </div>
                  </div>
                </div>

                <div className={styles['modal-chart-canvas']}>
                  <StockPriceChart name={stock.itmsNm} data={detailData} loading={chartLoading} error={chartError} chartType={chartType} period={period} />
                </div>
              </div>
            )}

            {/* 뉴스 탭 */}
            {activeTab === 'news' && (
              <div className={styles['modal-news-wrap']}>
                {newsLoading ? (
                  <SkeletonNews />
                ) : newsError && news.length === 0 ? (
                  <div className={styles['modal-news-empty']} role="alert">{serverMessage(newsError) || '뉴스를 불러오지 못했습니다.'}</div>
                ) : news.length > 0 ? (
                  news.map((n: NewsItem, i: number) => (
                    <a
                      key={i}
                      href={n.originallink || n.link}
                      target="_blank"
                      rel="noreferrer"
                      className={styles['modal-news-item']}>
                      <div className={styles['modal-news-title']}>{n.title}</div>
                      <div className={styles['modal-news-desc']}>{n.description}</div>
                      <div className={styles['modal-news-date']}>{formatNewsDate(n.pubDate)}</div>
                    </a>
                  ))
                ) : (
                  <div className={styles['modal-news-empty']}>관련 뉴스가 없습니다.</div>
                )}
              </div>
            )}

            {/* AI 분석 탭 */}
            {activeTab === 'ai' && (
              <div className={styles['modal-tab-pane']}>
                <AiAnalysis type="stock" stock={stock} />
              </div>
            )}

            {/* 토론 탭 */}
            {activeTab === 'chat' && (
              <div className={styles['modal-tab-pane']}>
                <StockChat ticker={stock.srtnCd} stockName={stock.itmsNm} />
              </div>
            )}

          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
