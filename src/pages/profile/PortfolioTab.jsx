import { useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useAddPortfolio, useDeletePortfolio } from '../../hooks/useQueries';
import { formatShortDate } from '../../utils/dateUtils';
import styles from '../../styles/pages/ProfilePage.module.css';
import utils from '../../styles/inline-utils.module.css';
import { upDownColors } from '../../utils/upDownColors';
import { pickStock } from '../../utils/stockSearch';
import { useToast } from '../../hooks/useToast';

export default function PortfolioTab({ portfolio, stockPrices }) {
  const addPortfolioMutation    = useAddPortfolio();
  const deletePortfolioMutation = useDeletePortfolio();
  const { showToast } = useToast();

  const [pfQuery,    setPfQuery]    = useState('');
  const [pfQty,      setPfQty]      = useState('');
  const [pfPrice,    setPfPrice]    = useState('');
  const [pfDate,     setPfDate]     = useState('');
  const [pfMsg,      setPfMsg]      = useState('');
  const [pfMsgType,  setPfMsgType]  = useState('');
  const [pfFormOpen, setPfFormOpen] = useState(false);
  const [pfSortKey,  setPfSortKey]  = useState('pnl');
  const [pfSortDir,  setPfSortDir]  = useState('desc');

  const pfStock = pickStock(pfQuery, stockPrices);

  const handleAddPortfolio = async () => {
    if (!pfStock) {
      setPfMsg('종목은 목록에서 골라 주세요(수집 중인 종목만 담을 수 있어요).'); setPfMsgType('error'); return;
    }
    if (!pfQty || !pfPrice || !pfDate) {
      setPfMsg('모든 항목을 입력해 주세요.'); setPfMsgType('error'); return;
    }
    const buyDate = pfDate.replace(/-/g, '');
    try {
      await addPortfolioMutation.mutateAsync({
        ticker: pfStock.srtnCd,
        quantity: parseFloat(pfQty),
        buyPrice: parseInt(pfPrice, 10),
        buyDate,
      });
      setPfQuery(''); setPfQty('');
      setPfPrice(''); setPfDate('');
      setPfMsg('');
      setPfFormOpen(false);
      showToast(`${pfStock.itmsNm}을(를) 포트폴리오에 담았어요.`, 'success'); // 폼이 닫혀도 보이게 토스트로
    } catch (err) {
      // 수량·매수가·매수일 범위 등은 서버가 이유를 알려준다.
      setPfMsg(err.response?.data?.message || '추가에 실패했어요.'); setPfMsgType('error');
    }
  };

  const priceMap = Object.fromEntries(
    stockPrices.map(s => [s.srtnCd, s.clpr || 0])
  );

  const enriched = portfolio.map(p => {
    const curPrice  = priceMap[p.ticker] || p.buyPrice; // 시세 0/없음은 매수가로(−100% 손실로 잡히지 않게)
    const hasPrice  = !!priceMap[p.ticker];
    const invested  = p.buyPrice * p.quantity;
    const evaluated = curPrice    * p.quantity;
    const pnl       = evaluated - invested;
    const rate      = p.buyPrice > 0 ? ((curPrice - p.buyPrice) / p.buyPrice * 100) : 0;
    return { ...p, curPrice, hasPrice, invested, evaluated, pnl, rate };
  });

  const totalBuy  = enriched.reduce((s, p) => s + p.invested,  0);
  const totalNow  = enriched.reduce((s, p) => s + p.evaluated, 0);
  const totalPnl  = totalNow - totalBuy;
  const totalRate = totalBuy > 0 ? (totalPnl / totalBuy * 100) : 0;
  const totalCls  = totalPnl > 0 ? 'up' : totalPnl < 0 ? 'down' : '';
  const totalSign = totalPnl > 0 ? '+' : '';

  const pricedOnly = enriched.filter(p => p.hasPrice);
  const topGainer  = pricedOnly.length
    ? [...pricedOnly].sort((a, b) => b.rate - a.rate)[0]
    : null;
  const topLoser   = pricedOnly.length
    ? [...pricedOnly].sort((a, b) => a.rate - b.rate)[0]
    : null;

  const chartOrdered = [...enriched].sort((a, b) => b.pnl - a.pnl);
  const { up, down } = upDownColors();
  const pnlColor  = pnl => pnl > 0 ? `${up}BF` : pnl < 0 ? `${down}BF` : 'rgba(142,142,147,0.5)';
  const pnlBorder = pnl => pnl > 0 ? up : pnl < 0 ? down : '#8E8E93';

  const sortedList = [...enriched].sort((a, b) => {
    const dir = pfSortDir === 'asc' ? 1 : -1;
    if (pfSortKey === 'pnl')   return (a.pnl - b.pnl) * dir;
    if (pfSortKey === 'rate')  return (a.rate - b.rate) * dir;
    if (pfSortKey === 'value') return (a.evaluated - b.evaluated) * dir;
    if (pfSortKey === 'name')  return a.stockName.localeCompare(b.stockName, 'ko') * dir;
    if (pfSortKey === 'date')  return String(a.buyDate || '').localeCompare(String(b.buyDate || '')) * dir;
    return 0;
  });

  return (
    <>
      {portfolio.length > 0 && (
        <div className={styles['pf-summary']}>
          <div className={styles['pf-summary-item']}>
            <span className={styles['pf-summary-label']}>총 투자금액</span>
            <span className={styles['pf-summary-value']}>{totalBuy.toLocaleString()}원</span>
          </div>
          <div className={styles['pf-summary-item']}>
            <span className={styles['pf-summary-label']}>총 평가금액</span>
            <span className={styles['pf-summary-value']}>{totalNow.toLocaleString()}원</span>
          </div>
          <div className={styles['pf-summary-item']}>
            <span className={styles['pf-summary-label']}>총 손익</span>
            <span className={`${styles['pf-summary-value']} ${totalCls}`}>
              {totalSign}{totalPnl.toLocaleString()}원
            </span>
          </div>
          <div className={styles['pf-summary-item']}>
            <span className={styles['pf-summary-label']}>수익률</span>
            <span className={`${styles['pf-summary-value']} ${totalCls}`}>
              {totalSign}{totalRate.toFixed(2)}%
            </span>
          </div>
        </div>
      )}

      {(topGainer || topLoser) && (
        <div className={styles['pf-highlight-row']}>
          {topGainer && topGainer.rate > 0 && (
            <div className={`${styles['pf-highlight']} ${styles['pf-highlight-up']}`}>
              <span className={styles['pf-highlight-badge']}>🏆 최고 수익</span>
              <p className={styles['pf-highlight-name']}>{topGainer.stockName}</p>
              <p className={styles['pf-highlight-rate']}>+{topGainer.rate.toFixed(2)}%</p>
              <p className={styles['pf-highlight-pnl']}>+{Math.round(topGainer.pnl).toLocaleString()}원</p>
            </div>
          )}
          {topLoser && topLoser.rate < 0 && (
            <div className={`${styles['pf-highlight']} ${styles['pf-highlight-down']}`}>
              <span className={styles['pf-highlight-badge']}>⚠ 최대 손실</span>
              <p className={styles['pf-highlight-name']}>{topLoser.stockName}</p>
              <p className={styles['pf-highlight-rate']}>{topLoser.rate.toFixed(2)}%</p>
              <p className={styles['pf-highlight-pnl']}>{Math.round(topLoser.pnl).toLocaleString()}원</p>
            </div>
          )}
        </div>
      )}

      {portfolio.length > 0 && (
        <div className={styles['pf-chart-wrap']}>
          <div className={`section-title ${utils['section-mb-12']}`}>종목별 손익 (손익 큰 순)</div>
          <Bar
            data={{
              labels: chartOrdered.map(p => p.stockName),
              datasets: [{
                label: '손익 (원)',
                data: chartOrdered.map(p => p.pnl),
                backgroundColor: chartOrdered.map(p => pnlColor(p.pnl)),
                borderColor:     chartOrdered.map(p => pnlBorder(p.pnl)),
                borderWidth: 1.5,
                borderRadius: 4,
              }]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { display: false },
                tooltip: {
                  callbacks: {
                    label: ctx => {
                      const v = ctx.raw;
                      const item = chartOrdered[ctx.dataIndex];
                      return [
                        `${v >= 0 ? '+' : ''}${Math.round(v).toLocaleString()}원`,
                        `수익률 ${item.rate >= 0 ? '+' : ''}${item.rate.toFixed(2)}%`,
                      ];
                    }
                  }
                }
              },
              scales: {
                y: { ticks: { callback: v => `${v >= 0 ? '+' : ''}${Number(v).toLocaleString()}` }, grid: { color: 'rgba(128,128,128,0.08)' } },
                x: { grid: { display: false } }
              }
            }}
          />
        </div>
      )}

      {portfolio.length > 0 && (
        <div className={styles['pf-chart-wrap']}>
          <div className={`section-title ${utils['section-mb-12']}`}>투자금 vs 평가금 비교</div>
          <Bar
            data={{
              labels: chartOrdered.map(p => p.stockName),
              datasets: [
                {
                  label: '투자금',
                  data: chartOrdered.map(p => p.invested),
                  backgroundColor: 'rgba(142,142,147,0.45)',
                  borderColor: '#8E8E93',
                  borderWidth: 1,
                  borderRadius: 4,
                },
                {
                  label: '평가금',
                  data: chartOrdered.map(p => p.evaluated),
                  backgroundColor: chartOrdered.map(p => pnlColor(p.pnl)),
                  borderColor:     chartOrdered.map(p => pnlBorder(p.pnl)),
                  borderWidth: 1.5,
                  borderRadius: 4,
                },
              ]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } },
                tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${Math.round(ctx.raw).toLocaleString()}원` } }
              },
              scales: {
                y: { ticks: { callback: v => `${Number(v).toLocaleString()}` }, grid: { color: 'rgba(128,128,128,0.08)' } },
                x: { grid: { display: false } }
              }
            }}
          />
        </div>
      )}

      {portfolio.length > 0 && (
        <div className={styles['pf-charts-row']}>
          <div className={styles['pf-chart-wrap']}>
            <div className={`section-title ${utils['section-mb-12']}`}>종목별 수익률</div>
            <Bar
              data={{
                labels: chartOrdered.map(p => p.stockName),
                datasets: [{
                  label: '수익률 (%)',
                  data: chartOrdered.map(p => p.rate),
                  backgroundColor: chartOrdered.map(p => pnlColor(p.pnl)),
                  borderColor:     chartOrdered.map(p => pnlBorder(p.pnl)),
                  borderWidth: 1.5,
                  borderRadius: 4,
                }]
              }}
              options={{
                responsive: true,
                plugins: {
                  legend: { display: false },
                  tooltip: { callbacks: { label: ctx => `${ctx.raw >= 0 ? '+' : ''}${ctx.raw.toFixed(2)}%` } }
                },
                scales: {
                  y: { ticks: { callback: v => `${Number(v) >= 0 ? '+' : ''}${Number(v).toFixed(1)}%` }, grid: { color: 'rgba(128,128,128,0.08)' } },
                  x: { grid: { display: false } }
                }
              }}
            />
          </div>
          <div className={styles['pf-chart-wrap']}>
            <div className={`section-title ${utils['section-mb-12']}`}>포트폴리오 구성 (투자금 기준)</div>
            <Doughnut
              data={{
                labels: enriched.map(p => p.stockName),
                datasets: [{
                  data: enriched.map(p => p.invested),
                  backgroundColor: ['#4f8ef7','#f76e6e','#4ec980','#f7c94f','#9b59b6','#1abc9c','#e67e22','#3498db','#e74c3c','#2ecc71'].slice(0, enriched.length),
                  borderWidth: 1,
                  borderColor: 'var(--surface-2)',
                }]
              }}
              options={{
                responsive: true,
                plugins: {
                  legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } },
                  tooltip: { callbacks: { label: ctx => `${ctx.label}: ${Number(ctx.raw).toLocaleString()}원 (${totalBuy > 0 ? (ctx.raw / totalBuy * 100).toFixed(1) : 0}%)` } }
                }
              }}
            />
          </div>
        </div>
      )}

      <div className={styles['pf-header']}>
        <div className={`section-title ${utils['section-margin-0']}`}>보유 종목 ({portfolio.length})</div>
        <div className={styles['pf-header-actions']}>
          {portfolio.length > 1 && (
            <>
              <select
                className={styles['pf-sort-select']}
                value={pfSortKey}
                onChange={e => setPfSortKey(e.target.value)}>
                <option value="pnl">손익순</option>
                <option value="rate">수익률순</option>
                <option value="value">평가금액순</option>
                <option value="name">이름순</option>
                <option value="date">매수일순</option>
              </select>
              <button
                className={styles['pf-sort-dir']}
                onClick={() => setPfSortDir(d => d === 'asc' ? 'desc' : 'asc')}
                title={pfSortDir === 'asc' ? '오름차순' : '내림차순'}>
                {pfSortDir === 'asc' ? '↑ 오름' : '↓ 내림'}
              </button>
            </>
          )}
          <button className={styles['btn-pf-add']} onClick={() => { setPfFormOpen(v => !v); setPfMsg(''); }}>
            {pfFormOpen ? '✕ 닫기' : '+ 종목 추가'}
          </button>
        </div>
      </div>

      {pfFormOpen && (
        <div className={styles['pf-form']}>
          <div className={styles['pf-form-row']}>
            <div className={styles['pf-form-field']}>
              <label className={styles['pf-form-label']} htmlFor="pf-stock">종목</label>
              <input id="pf-stock" className="form-input" placeholder="종목명 또는 코드로 검색" value={pfQuery}
                list="pf-stock-list" autoComplete="off" maxLength={60}
                onChange={e => setPfQuery(e.target.value)} />
              <datalist id="pf-stock-list">
                {stockPrices.map(s => <option key={s.srtnCd} value={`${s.itmsNm} (${s.srtnCd})`} />)}
              </datalist>
              {pfQuery && !pfStock && <span className={styles['pf-form-label']}>목록에서 골라 주세요</span>}
            </div>
          </div>
          <div className={styles['pf-form-row']}>
            <div className={styles['pf-form-field']}>
              <label className={styles['pf-form-label']}>보유수량</label>
              <input className="form-input" type="number" placeholder="예: 10" value={pfQty}
                onChange={e => setPfQty(e.target.value)} min="0" step="0.01" />
            </div>
            <div className={styles['pf-form-field']}>
              <label className={styles['pf-form-label']}>매수가 (원)</label>
              <input className="form-input" type="number" placeholder="예: 72000" value={pfPrice}
                onChange={e => setPfPrice(e.target.value)} min="0" />
            </div>
            <div className={styles['pf-form-field']}>
              <label className={styles['pf-form-label']}>매수일</label>
              <input className="form-input" type="date" value={pfDate}
                onChange={e => setPfDate(e.target.value)} />
            </div>
          </div>
          {pfMsg && <p className={`feedback-msg ${pfMsgType}`} role="alert">{pfMsg}</p>}
          <button
            className="btn btn-primary"
            onClick={handleAddPortfolio}
            disabled={addPortfolioMutation.isPending}>
            {addPortfolioMutation.isPending ? '추가 중...' : '추가'}
          </button>
        </div>
      )}

      {portfolio.length === 0 ? (
        <div className={styles['profile-empty']}>보유 종목이 없어요.</div>
      ) : (
        <div className={styles['pf-list']}>
          {sortedList.map(p => {
            const cls  = p.pnl > 0 ? 'up' : p.pnl < 0 ? 'down' : '';
            const sign = p.pnl > 0 ? '+' : '';
            return (
              <div key={p.portfolioId} className={styles['pf-item']}>
                <div className={styles['pf-item-left']}>
                  <p className={styles['pf-item-name']}>{p.stockName}</p>
                  <p className={styles['pf-item-meta']}>
                    {p.ticker} &middot; {p.quantity}주 &middot; 매수 {p.buyPrice.toLocaleString()}원 &middot; {formatShortDate(p.buyDate)}
                  </p>
                </div>
                <div className={styles['pf-item-right']}>
                  {p.hasPrice ? (
                    <>
                      <p className={styles['pf-item-cur']}>{p.curPrice.toLocaleString()}원</p>
                      <p className={`${styles['pf-item-pnl']} ${cls}`}>
                        {sign}{Math.round(p.pnl).toLocaleString()}원 ({sign}{p.rate.toFixed(2)}%)
                      </p>
                    </>
                  ) : (
                    <p className={`${styles['pf-item-cur']} ${utils['text-tertiary']}`}>현재가 없음</p>
                  )}
                  <button
                    className={styles['btn-pf-delete']}
                    type="button"
                    aria-label={`${p.stockName || p.ticker} 삭제`}
                    onClick={() => {
                      if (!window.confirm(`${p.stockName || p.ticker}을(를) 포트폴리오에서 삭제할까요?`)) return;
                      deletePortfolioMutation.mutate(p.portfolioId, {
                        onError: err => showToast(err.response?.data?.message || '삭제에 실패했어요.', 'error'),
                      });
                    }}
                    disabled={deletePortfolioMutation.isPending}>
                    삭제
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
