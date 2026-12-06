import styles from '../styles/components/Tabs.module.css';

interface Props<K extends string> {
  label: string; // 탭 묶음 이름(화면 읽기용)
  idPrefix: string; // 탭 id 는 `${idPrefix}-tab-${key}`, 패널 id 는 `${idPrefix}-panel-${key}`(패널은 부르는 쪽이 그린다)
  tabs: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
}

/** 카드 안 분절형 탭. 보이지 않는 패널을 가리키지 않게 aria-controls 는 고른 탭에만 단다. */
export default function Tabs<K extends string>({ label, idPrefix, tabs, value, onChange }: Props<K>) {
  return (
    <div className={styles.tabs} role="tablist" aria-label={label}>
      {tabs.map(t => (
        <button
          key={t.key}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${t.key}`}
          aria-selected={value === t.key}
          aria-controls={value === t.key ? `${idPrefix}-panel-${t.key}` : undefined}
          className={`${styles.tab} ${value === t.key ? styles.tabActive : ''}`}
          onClick={() => onChange(t.key)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
