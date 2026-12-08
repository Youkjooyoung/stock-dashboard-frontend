import { useNavigate } from 'react-router-dom';
import { maskPhone } from '../utils/maskUtils';
import shared from '../styles/pages/AuthShared.module.css';
import styles from '../styles/components/ExistingAccountStep.module.css';

const PROVIDER_LABELS = {
  EMAIL: '이메일',
  KAKAO: '카카오',
  GOOGLE: '구글',
  NAVER: '네이버',
};

const PROVIDER_ICONS = {
  EMAIL: '@',
  KAKAO: 'K',
  GOOGLE: 'G',
  NAVER: 'N',
};

/** 소셜 가입에서는 휴대폰 번호를 받지 않고, 다시 가입할 수도 없어 phone·onRetry 를 넘기지 않는다.
 * @param {{ phone?: string, provider?: string | null, maskedEmail?: string | null, onRetry?: () => void }} props */
export default function ExistingAccountStep({ phone, provider, maskedEmail, onRetry }) {
  const navigate = useNavigate();

  const providerKey = provider ? String(provider).toUpperCase() : 'EMAIL';
  const providerLabel = PROVIDER_LABELS[providerKey] || '이메일';
  const providerIcon = PROVIDER_ICONS[providerKey] || '@';
  const providerCls = providerKey.toLowerCase();

  // 가려진 이메일(ab***@)을 로그인 칸에 채우면 로그인이 실패하므로 빈 칸으로 보낸다.
  const handleGoLogin = () => navigate('/login');

  return (
    <>
      <div className="auth-hero">
        <div className="auth-hero-emoji">👤</div>
        <h1 className="auth-hero-title">이미 가입된<br/>계정입니다</h1>
        <p className="auth-hero-sub">
          본인인증된 휴대폰 번호로<br/>이미 가입된 계정이 있습니다
        </p>
        {phone && (
          <div className="auth-email-pill">
            <span className={`${shared['email-pill-icon']} ${styles['phone-icon']}`}>📱</span>
            {maskPhone(phone)}
          </div>
        )}
        <div className={styles['provider-pill']}>
          <span className={`${styles['provider-icon']} ${styles[providerCls]}`}>{providerIcon}</span>
          <span className={styles['provider-name']}>{providerLabel}</span>
          {maskedEmail && <span className={styles['masked-email']}>· {maskedEmail}</span>}
        </div>
      </div>

      <div className="auth-cta-bar">
        <button type="button" className="auth-btn" onClick={handleGoLogin}>
          {providerKey === 'EMAIL' ? '로그인하러 가기' : `${providerLabel}로 로그인하러 가기`}
        </button>
        {providerKey !== 'EMAIL' && (
          <p className="auth-help-msg">로그인 화면 아래의 {providerLabel} 버튼으로 로그인해 주십시오.</p>
        )}
        {onRetry && (
          <button
            type="button"
            className={`auth-btn auth-btn-secondary ${shared['btn-secondary-spaced']}`}
            onClick={onRetry}>
            다른 계정으로 가입
          </button>
        )}
      </div>
    </>
  );
}
