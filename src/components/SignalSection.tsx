import { useState } from 'react';
import Tabs from './Tabs';
import { useSignals } from '../hooks/useQueries';
import { changeArrow } from '../utils/stockChange';
import { formatBasDt } from '../utils/marketStatus';
import { serverMessage } from '../api/axiosInstance';
import type { Signal, SignalType } from '../types';
import styles from '../styles/components/SignalSection.module.css';

const won = (v: number) => `${v.toLocaleString()}원`;

// 기준값은 백엔드 SignalService 상수와 같다. value 의 뜻이 종류마다 달라 문구를 따로 둔다.
const TYPES: { key: SignalType; label: string; desc: string; value: (v: number) => string }[] = [
  { key: 'NEW_HIGH_52W', label: '52주 신고가', desc: '종가가 지난 1년 최고가 이상인 종목입니다.', value: v => `직전 최고 ${won(v)}` },
  { key: 'NEW_LOW_52W',  label: '52주 신저가', desc: '종가가 지난 1년 최저가 이하인 종목입니다.', value: v => `직전 최저 ${won(v)}` },
  { key: 'VOLUME_SURGE', label: '거래량 급증', desc: '거래량이 최근 20거래일 평균의 3배 이상인 종목입니다.', value: v => `평소의 ${v}배` },
  { key: 'UP_STREAK',    label: '연속 상승',   desc: '종가가 5거래일 이상 연속으로 오른 종목입니다.', value: v => `${v}일 연속` },
  { key: 'DOWN_STREAK',  label: '연속 하락',   desc: '종가가 5거래일 이상 연속으로 내린 종목입니다.', value: v => `${v}일 연속` },
  { key: 'GOLDEN_CROSS', label: '골든크로스',  desc: '20일 이동평균이 60일 이동평균을 위로 뚫은 종목입니다.', value: v => `20일선 ${won(v)}` },
  { key: 'DEAD_CROSS',   label: '데드크로스',  desc: '20일 이동평균이 60일 이동평균을 아래로 뚫은 종목입니다.', value: v => `20일선 ${won(v)}` },
];

export default function SignalSection({ onSelect }: { onSelect: (signal: Signal) => void }) {
  const [type, setType] = useState<SignalType>('NEW_HIGH_52W');
  const { data, isLoading, isError, error } = useSignals();
  const signals: Signal[] = data ?? [];
  const current = TYPES.find(t => t.key === type)!;
  const rows = signals.filter(s => s.type === type);

  return (
    <section className={styles.box} aria-labelledby="signal-title">
      <div className={styles.head}>
        <h2 id="signal-title" className={styles.title}>오늘의 시그널</h2>
        <p className={styles.note}>
          {signals[0] ? `${formatBasDt(signals[0].basDt)} 종가 기준 · ` : ''}등락은 전일 대비 · 투자 권유가 아닙니다.
        </p>
      </div>

      <div className={styles['tabs-scroll']}>
        <Tabs
          label="시그널 종류"
          idPrefix="signal"
          tabs={TYPES.map(t => ({ key: t.key, label: `${t.label} ${signals.filter(s => s.type === t.key).length}` }))}
          value={type}
          onChange={setType}
        />
      </div>

      <div role="tabpanel" id={`signal-panel-${type}`} aria-labelledby={`signal-tab-${type}`}>
        <p className={styles.desc}>{current.desc}</p>
        {isLoading ? (
          <p className={styles.empty}>시그널을 불러오는 중입니다.</p>
        ) : isError ? (
          <p className={styles.empty} role="alert">{serverMessage(error) || '시그널을 불러오지 못했습니다.'}</p>
        ) : rows.length === 0 ? (
          <p className={styles.empty}>오늘 해당 종목이 없습니다.</p>
        ) : (
          <ol className={styles.list}>
            {rows.map(s => {
              const cls = s.changeRate > 0 ? styles.up : s.changeRate < 0 ? styles.down : '';
              return (
                <li key={s.itemId}>
                  <button type="button" className={styles.row} onClick={() => onSelect(s)}>
                    <span className={styles.name}>
                      {s.itmsNm}
                      <span className={styles.code}>{s.srtnCd} · {s.mrktCtg}</span>
                    </span>
                    <span className={styles.price}>{won(s.clpr)}</span>
                    <span className={`${styles.rate} ${cls}`}>
                      {changeArrow(s.changeRate)} {Math.abs(s.changeRate).toFixed(2)}%
                    </span>
                    <span className={styles.value}>{current.value(s.value)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
