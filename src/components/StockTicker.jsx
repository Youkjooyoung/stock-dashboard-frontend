import { useState } from 'react';
import { useStockPrices } from '../hooks/useQueries';
import { formatBasDt, latestBasDt } from '../utils/marketStatus';
import StockModal from './StockModal';

export default function StockTicker() {
  const { data: stocks = [] } = useStockPrices();
  const [selected, setSelected] = useState(null);

  if (stocks.length === 0) return null;

  const tickerStocks = [...stocks]
    .sort((a, b) => b.trqu - a.trqu)
    .slice(0, 25)
    .map(s => {
      const open  = s.mkp  || 0;
      const close = s.clpr || 0;
      const rate  = open > 0 ? ((close - open) / open * 100) : 0;
      return { ...s, rate };
    });

  const items = [...tickerStocks, ...tickerStocks];

  return (
    <div className="ticker">
      <div className="ticker-label">{formatBasDt(latestBasDt(stocks))} 종가</div>
      <div className="ticker-track-wrap">
        <div className="ticker-track">
          {items.map((s, i) => {
            const cls  = s.rate > 0 ? 'up' : s.rate < 0 ? 'down' : 'flat';
            const sign = s.rate > 0 ? '▲' : s.rate < 0 ? '▼' : '−';
            return (
              <button
                key={i}
                type="button"
                className="ticker-item"
                onClick={() => setSelected(s)}
                title={`${s.itmsNm} ${(s.clpr || 0).toLocaleString()}원 (${sign}${Math.abs(s.rate).toFixed(2)}%)`}>
                <span className="ticker-name">{s.itmsNm}</span>
                <span className={`ticker-price ${cls}`}>
                  {(s.clpr || 0).toLocaleString()}
                </span>
                <span className={`ticker-rate ${cls}`}>
                  {sign}{Math.abs(s.rate).toFixed(2)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <StockModal stock={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
