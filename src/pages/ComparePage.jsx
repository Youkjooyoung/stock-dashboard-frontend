import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../hooks/useToast';
import { isoToApiDate } from '../utils/dateUtils';
import { formatBasDt } from '../utils/marketStatus';
import { changeArrow } from '../utils/stockChange';
import { chartAriaLabel } from '../utils/chartLabel';
import { Line } from 'react-chartjs-2';
import { useMutation } from '@tanstack/react-query';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  LineElement, PointElement, Title, Tooltip, Legend
} from 'chart.js';
import api, { serverMessage } from '../api/axiosInstance';
import { useStockPrices } from '../hooks/useQueries';
import { pickStock } from '../utils/stockSearch';
import styles from '../styles/pages/ComparePage.module.css';
import utils from '../styles/inline-utils.module.css';

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement, Title, Tooltip, Legend);

const COLORS = ['#6366F1', '#E24C4B', '#3B7AD9', '#F59E0B', '#F472B6'];


// 로컬 날짜 'YYYY-MM-DD' (date input 값 형식)
const isoDaysAgo = (days) => { const d = new Date(); d.setDate(d.getDate() - days); return d.toLocaleDateString('sv-SE'); };

export default function ComparePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: stocks = [] } = useStockPrices();
  const nameOf = (t) => stocks.find(s => s.srtnCd === t)?.itmsNm;

  const [tickerInput, setTickerInput] = useState('');
  const [tickers, setTickers]         = useState([]);
  const [startDate, setStartDate]     = useState(() => isoDaysAgo(30));
  const [endDate, setEndDate]         = useState(() => isoDaysAgo(0));
  const [chartData, setChartData] = useState(null);
  const [statsData, setStatsData] = useState([]);

  const addTicker = () => {
    // 목록에서 고른 '이름 (코드)'·이름·코드 모두 받는다. 목록에 없으면 입력한 코드를 그대로 쓴다.
    const t = (pickStock(tickerInput, stocks)?.srtnCd ?? tickerInput.trim()).toUpperCase();
    if (!t || tickers.includes(t)) return;
    if (tickers.length >= 5) { showToast('최대 5개까지 비교할 수 있습니다.', 'warning'); return; }
    setTickers(prev => [...prev, t]);
    setTickerInput('');
  };

  const removeTicker = (t) => setTickers(prev => prev.filter(x => x !== t));

  const searchMutation = useMutation({
    mutationFn: async ({ tickers, startDate, endDate }) => {
      const results = await Promise.all(
        tickers.map(t =>
          api.get(`/stock/prices/${encodeURIComponent(t)}/range`, {
            params: { startDate: isoToApiDate(startDate), endDate: isoToApiDate(endDate) }
          }).then(res => ({ ticker: t, data: res.data }))
        )
      );

      const allDates = [...new Set(
        results.flatMap(r => r.data.map(d => d.basDt))
      )].sort();

      const datasets = results.map((r, i) => ({
        label: r.data[0]?.itmsNm || r.ticker,
        data: allDates.map(date => {
          const found = r.data.find(d => d.basDt === date);
          return found ? found.clpr : null;
        }),
        borderColor: COLORS[i],
        backgroundColor: COLORS[i] + '20',
        tension: 0.3,
        fill: false,
        pointRadius: 4,
        spanGaps: true,
      }));

      const stats = results.map((r, i) => {
        if (r.data.length === 0) return null;
        const first  = r.data[0];
        const last   = r.data[r.data.length - 1];
        const change = last.clpr - first.clpr;
        const rate   = first.clpr > 0 ? ((change / first.clpr) * 100).toFixed(2) : '0.00';
        return {
          ticker: r.ticker,
          name:   first.itmsNm || r.ticker,
          color:  COLORS[i],
          start:  first.clpr,
          end:    last.clpr,
          change,
          rate,
          high:   Math.max(...r.data.map(d => d.hipr)),
          low:    Math.min(...r.data.map(d => d.lopr)),
          volume: r.data.reduce((s, d) => s + d.trqu, 0),
        };
      }).filter(Boolean);

      return { chartData: { labels: allDates.map(formatBasDt), datasets }, stats };
    },
    onSuccess: ({ chartData, stats }) => {
      setChartData(chartData);
      setStatsData(stats);
    },
    onError: (err) => showToast(serverMessage(err) || '조회에 실패했습니다. 종목을 확인해 주십시오.', 'error'),
  });

  const handleSearch = () => {
    if (tickers.length === 0) { showToast('비교할 종목을 추가해 주십시오.', 'warning'); return; }
    searchMutation.mutate({ tickers, startDate, endDate });
  };

  return (
    <div>
      <div className={styles['compare-main']}>

        {/* 페이지 헤더 */}
        <div className={styles['compare-page-header']}>
          <h1 className={styles['compare-page-title']}>종목 비교 &amp; 날짜 범위 조회</h1>
          <button type="button" className={styles['btn-back']} onClick={() => navigate('/')}>← 대시보드</button>
        </div>

        {/* 컨트롤 패널 */}
        <div className={styles['compare-controls']}>
          <div className={styles['control-group']}>
            <label className={styles['control-label']} htmlFor="compare-stock">종목 (최대 5개)</label>
            <div className={styles['control-row']}>
              <input
                id="compare-stock"
                className={styles['control-input']}
                placeholder="종목명 또는 코드"
                list="compare-stock-list"
                autoComplete="off"
                value={tickerInput}
                onChange={e => setTickerInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addTicker()}
              />
              <datalist id="compare-stock-list">
                {stocks.map(s => <option key={s.srtnCd} value={`${s.itmsNm} (${s.srtnCd})`} />)}
              </datalist>
              <button type="button" className={styles['btn-search']} onClick={addTicker}>추가</button>
            </div>
          </div>

          <div className={styles['control-group']}>
            <label className={styles['control-label']} htmlFor="compare-start">시작일</label>
            <input
              id="compare-start"
              className={`${styles['control-input']} ${styles['date-input']}`}
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              onClick={e => e.currentTarget.showPicker?.()}
              max={endDate}
            />
          </div>

          <div className={styles['control-group']}>
            <label className={styles['control-label']} htmlFor="compare-end">종료일</label>
            <input
              id="compare-end"
              className={`${styles['control-input']} ${styles['date-input']}`}
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              onClick={e => e.currentTarget.showPicker?.()}
              min={startDate}
            />
          </div>

          <button type="button" className={styles['btn-search']} onClick={handleSearch} disabled={searchMutation.isPending}>
            {searchMutation.isPending ? <><span className="spinner" />조회 중</> : '🔍 조회'}
          </button>
        </div>

        {/* 선택된 종목 태그 */}
        {tickers.length > 0 && (
          <div className={styles['ticker-tags']}>
            {tickers.map((t, i) => (
              <span key={t} className={styles['ticker-tag']} style={{ '--tag-color': COLORS[i] }}>
                {nameOf(t) || t}
                <button type="button" className={styles['ticker-tag-remove']} onClick={() => removeTicker(t)} aria-label={`${nameOf(t) || t} 빼기`}>✕</button>
              </span>
            ))}
          </div>
        )}

        {/* 차트 + 통계 */}
        {chartData ? (
          <>
            <div className={styles['compare-chart-box']}>
              <h3 className={styles['compare-chart-title']}>종가 추이 비교</h3>
              <Line
                data={chartData}
                aria-label={chartAriaLabel('종가 추이 비교', chartData)}
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                      callbacks: {
                        label: ctx => `${ctx.dataset.label}: ${ctx.raw?.toLocaleString()}원`
                      }
                    }
                  },
                  scales: {
                    y: {
                      ticks: { callback: v => v.toLocaleString() + '원' },
                      grid: { color: 'rgba(0,0,0,0.05)' }
                    },
                    x: { grid: { display: false } }
                  }
                }}
              />
            </div>

            <div className={styles['compare-stats']}>
              {statsData.map(s => (
                <div key={s.ticker} className={`${styles['compare-stat-card']} ${utils['dynamic-border-left']}`} style={{ '--accent-color': s.color }}>
                  <p className={styles['stat-ticker']}>{s.ticker}</p>
                  <p className={styles['stat-name']}>{s.name}</p>
                  <div className={styles['stat-row']}>
                    <span className={styles['stat-key']}>시작가</span>
                    <span className={styles['stat-val']}>{s.start.toLocaleString()}원</span>
                  </div>
                  <div className={styles['stat-row']}>
                    <span className={styles['stat-key']}>종료가</span>
                    <span className={styles['stat-val']}>{s.end.toLocaleString()}원</span>
                  </div>
                  <div className={styles['stat-row']}>
                    <span className={styles['stat-key']}>변동</span>
                    <span className={`${styles['stat-val']} ${s.change > 0 ? 'up' : s.change < 0 ? 'down' : 'flat'}`}>
                      {changeArrow(s.change)} {Math.abs(s.change).toLocaleString()}원 ({s.rate}%)
                    </span>
                  </div>
                  <div className={styles['stat-row']}>
                    <span className={styles['stat-key']}>최고가</span>
                    <span className={styles['stat-val']}>{s.high.toLocaleString()}원</span>
                  </div>
                  <div className={styles['stat-row']}>
                    <span className={styles['stat-key']}>최저가</span>
                    <span className={styles['stat-val']}>{s.low.toLocaleString()}원</span>
                  </div>
                  <div className={styles['stat-row']}>
                    <span className={styles['stat-key']}>총 거래량</span>
                    <span className={styles['stat-val']}>{s.volume.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className={styles['compare-empty']}>
            <span className={styles['compare-empty-icon']}>📊</span>
            <p className={styles['compare-empty-title']}>종목코드를 입력하고 조회하십시오</p>
            <p className={styles['compare-empty-sub']}>최대 5개 종목을 동시에 비교할 수 있습니다</p>
          </div>
        )}
      </div>
    </div>
  );
}
