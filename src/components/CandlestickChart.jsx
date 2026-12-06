import { useEffect, useRef, useState } from 'react';
import { createChart, CandlestickSeries, HistogramSeries, LineSeries } from 'lightweight-charts';
import { sma } from '../utils/movingAverage';
import { upDownColors } from '../utils/upDownColors';
import styles from '../styles/components/CandlestickChart.module.css';

// 이동평균선. 서로 밝기가 달라 색만으로 구분하지 않아도 범례 이름으로 읽힌다.
const MAS = [
  { n: 5,  color: '#E8590C' },
  { n: 20, color: '#7048E8' },
  { n: 60, color: '#2B8A3E' },
];
// 일봉에서 처음 보여 줄 기간(영업일 수). 0 = 전체.
const RANGES = [
  { label: '1개월', bars: 21 },
  { label: '3개월', bars: 63 },
  { label: '6개월', bars: 126 },
  { label: '1년',   bars: 250 },
  { label: '전체',  bars: 0 },
];

function toTime(basDt) {
  const s = String(basDt);
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

function toBar(d) {
  return { time: toTime(d.basDt), open: d.mkp, high: d.hipr, low: d.lopr, close: d.clpr, vol: d.trqu || 0 };
}

// 일봉을 keyOf(날짜)가 같은 것끼리 묶어 주봉·월봉을 만든다.
function aggregate(daily, keyOf) {
  const groups = new Map();
  daily.forEach(b => {
    const key = keyOf(b.time);
    const g = groups.get(key);
    if (!g) {
      groups.set(key, { ...b, time: key });
    } else {
      g.high  = Math.max(g.high, b.high);
      g.low   = Math.min(g.low, b.low);
      g.close = b.close;
      g.vol  += b.vol;
    }
  });
  return [...groups.values()];
}

function weekKey(time) {
  const date = new Date(time);
  const day = date.getDay();
  date.setDate(date.getDate() - (day === 0 ? 6 : day - 1));
  return date.toISOString().slice(0, 10);
}

const monthKey = time => `${time.slice(0, 7)}-01`;

const fmt = v => (v == null ? '-' : Number(v).toLocaleString('ko-KR'));

/** @param {{ data?: { basDt: string, mkp?: number, clpr?: number, hipr?: number, lopr?: number, trqu?: number }[], period?: string, height?: number }} props */
export default function CandlestickChart({ data = [], period = '일', height = 420 }) {
  const containerRef = useRef(null);
  const [range, setRange] = useState('3개월');
  const [legend, setLegend] = useState(null);

  useEffect(() => {
    if (!containerRef.current || data.length === 0) return;

    // 시가/고가/저가/종가 중 하나라도 0이면 차트에서 제외 (잘못된 데이터)
    const daily = data
      .filter(d => d.mkp > 0 && d.hipr > 0 && d.lopr > 0 && d.clpr > 0)
      .sort((a, b) => String(a.basDt).localeCompare(String(b.basDt)))
      .map(toBar);
    const bars = period === '주' ? aggregate(daily, weekKey)
               : period === '월' ? aggregate(daily, monthKey)
               : daily;
    if (bars.length === 0) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const { up: upColor, down: downColor } = upDownColors();
    const borderColor = isDark ? '#2a2e39' : '#e5e7eb';
    const gridColor = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    const crosshairColor = isDark ? 'rgba(255,255,255,0.55)' : 'rgba(60,60,70,0.55)';

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height,
      layout: {
        background: { color: 'transparent' },
        textColor: isDark ? '#8b95a1' : '#6b7280',
        fontSize: 11,
        fontFamily: "'D2Coding', ui-monospace, Consolas, monospace",
        panes: { separatorColor: borderColor },
      },
      grid: { vertLines: { color: gridColor }, horzLines: { color: gridColor } },
      crosshair: {
        mode: 1,
        vertLine: { color: crosshairColor, width: 1, style: 3, labelBackgroundColor: '#2a2e39' },
        horzLine: { color: crosshairColor, width: 1, style: 3, labelBackgroundColor: '#2a2e39' },
      },
      rightPriceScale: { borderColor, scaleMargins: { top: 0.08, bottom: 0.06 } },
      timeScale: { borderColor, timeVisible: false, rightOffset: 2 },
      localization: { priceFormatter: p => Math.round(p).toLocaleString('ko-KR') },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor, downColor,
      borderUpColor: upColor, borderDownColor: downColor,
      wickUpColor: upColor, wickDownColor: downColor,
      priceLineStyle: 2,
      priceFormat: { type: 'price', precision: 0, minMove: 1 },
    });
    candleSeries.setData(bars);

    const maValues = MAS.map(({ n, color }) => {
      const values = sma(bars, n);
      chart.addSeries(LineSeries, {
        color, lineWidth: 1,
        priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false,
      }).setData(values);
      return new Map(values.map(v => [v.time, v.value]));
    });

    // 거래량은 아래 칸(pane 1)에 따로 그린다.
    const volSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceLineVisible: false,
      lastValueVisible: false,
    }, 1);
    volSeries.setData(bars.map(b => ({
      time: b.time,
      value: b.vol,
      color: b.close >= b.open ? `${upColor}73` : `${downColor}73`,
    })));
    chart.panes()[1]?.setHeight(Math.round(height * 0.22));

    const byTime = new Map(bars.map(b => [b.time, b]));
    const last = bars[bars.length - 1];
    const showLegend = (bar) => setLegend({
      ...bar,
      up: bar.close >= bar.open,
      ma: MAS.map((m, i) => ({ ...m, value: maValues[i].get(bar.time) })),
    });
    showLegend(last);
    chart.subscribeCrosshairMove(param => {
      showLegend((param.time && byTime.get(param.time)) || last);
    });

    const visible = RANGES.find(r => r.label === range)?.bars || 0;
    if (period === '일' && visible > 0 && bars.length > visible) {
      chart.timeScale().setVisibleLogicalRange({ from: bars.length - visible, to: bars.length + 1 });
    } else {
      chart.timeScale().fitContent();
    }

    const ro = new ResizeObserver(() => {
      if (containerRef.current) chart.applyOptions({ width: containerRef.current.clientWidth });
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [data, period, height, range]);

  if (data.length === 0) return null;

  return (
    <div className={styles['candle-wrap']}>
      {period === '일' && (
        <div className={styles.ranges} role="group" aria-label="기간">
          {RANGES.map(r => (
            <button
              key={r.label}
              type="button"
              aria-pressed={range === r.label}
              className={`${styles['range-btn']} ${range === r.label ? styles.active : ''}`}
              onClick={() => setRange(r.label)}>
              {r.label}
            </button>
          ))}
        </div>
      )}
      {legend && (
        <div className={styles.legend}>
          <span>{legend.time}</span>
          <span>시 <b className={styles.up}>{fmt(legend.open)}</b></span>
          <span>고 <b className={styles.up}>{fmt(legend.high)}</b></span>
          <span>저 <b className={styles.down}>{fmt(legend.low)}</b></span>
          <span>종 <b className={legend.up ? styles.up : styles.down}>{fmt(legend.close)}</b></span>
          <span>거래량 <b>{fmt(legend.vol)}</b></span>
          <span className={styles['legend-ma']}>
            {legend.ma.map(m => (
              <span key={m.n}>
                <i style={{ background: m.color }} aria-hidden="true" />MA{m.n} <b>{fmt(m.value)}</b>
              </span>
            ))}
          </span>
        </div>
      )}
      <div ref={containerRef} className={styles['candle-container']} />
    </div>
  );
}
