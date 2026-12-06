import { useQueryClient } from '@tanstack/react-query';
import api, { serverMessage } from '../../api/axiosInstance';
import { QUERY_KEYS, useAiUsage, useInvestStyle } from '../../hooks/useQueries';
import { useToast } from '../../hooks/useToast';
import section from '../../styles/pages/SectionPage.module.css';

const STYLES = [
  { value: '', label: '선택 안 함', desc: 'AI가 일반적인 관점으로 답합니다.' },
  { value: 'SHORT', label: '단기', desc: '며칠~몇 주. 단기 흐름·거래량·위험을 중심으로.' },
  { value: 'LONG', label: '장기', desc: '몇 년. 하루 등락보다 장기 추세를 중심으로.' },
  { value: 'STABLE', label: '안정형', desc: '원금 보존. 하락 위험과 변동성을 중심으로.' },
];

/** 계정 설정 > AI 사용: 최근 1시간 사용량과 AI 분석에 반영할 투자 성향. */
export default function AiSettingsTab() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data: usage, error: usageError } = useAiUsage();
  const { data: style = '', error: styleError } = useInvestStyle();

  const save = async (value) => {
    try {
      await api.put('/user/invest-style', { investStyle: value });
      queryClient.setQueryData(QUERY_KEYS.investStyle, value);
      showToast(value ? '투자 성향을 저장했습니다.' : '투자 성향을 해제했습니다.', 'success');
    } catch (err) {
      showToast(serverMessage(err) || '저장하지 못했습니다.', 'error');
    }
  };

  const used = usage?.used ?? 0;
  const limit = usage?.limit ?? 0;
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  return (
    <>
      <section className={section.card}>
        <h2 className={section.cardTitle}>AI 분석 사용량</h2>
        {usageError
          ? <p className={section.rowDesc} role="alert">{serverMessage(usageError) || 'AI 사용량을 불러오지 못했습니다.'}</p>
          : <p className={section.rowDesc}>최근 1시간 동안 {used}회 사용 · 한도 {limit}회 · 남은 횟수 {Math.max(0, limit - used)}회</p>}
        <div className={section.usageBar} role="progressbar" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit} aria-label="AI 분석 사용량">
          <div style={{ width: `${pct}%` }} />
        </div>
      </section>

      <section className={section.card}>
        <h2 className={section.cardTitle}>투자 성향</h2>
        <p className={section.rowDesc}>정해 두면 AI 종목·포트폴리오 분석이 이 성향에 맞춰 답합니다. 투자 판단은 직접 하셔야 합니다.</p>
        {styleError && <p className={section.rowDesc} role="alert">{serverMessage(styleError) || '저장된 투자 성향을 불러오지 못했습니다.'}</p>}
        <div className={section.choiceList} role="radiogroup" aria-label="투자 성향">
          {STYLES.map(s => (
            <button
              key={s.value || 'none'}
              type="button"
              role="radio"
              aria-checked={style === s.value}
              className={`${section.choice} ${style === s.value ? section.choiceActive : ''}`}
              onClick={() => style !== s.value && save(s.value)}>
              <span className={section.rowTitle}>{s.label}</span>
              <span className={section.rowDesc}>{s.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
