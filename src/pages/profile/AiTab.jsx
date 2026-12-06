import AiAnalysis from '../../components/AiAnalysis';
import styles from '../../styles/pages/ProfilePage.module.css';
import utils from '../../styles/inline-utils.module.css';

export default function AiTab({ portfolio, stockPrices }) {
  const priceMap = Object.fromEntries(
    stockPrices.map(s => [s.srtnCd, s.clpr || 0])
  );
  return (
    <>
      <div className={`section-title ${utils['section-mb-16']}`}>포트폴리오 AI 분석</div>
      {portfolio.length === 0 ? (
        <div className={styles['profile-empty']}>
          포트폴리오 탭에서 종목을 추가하면 AI 분석을 받을 수 있습니다.
        </div>
      ) : (
        <AiAnalysis type="portfolio" portfolio={portfolio} priceMap={priceMap} />
      )}
    </>
  );
}
