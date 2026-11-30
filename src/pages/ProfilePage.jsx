import { useState, useRef, useEffect } from 'react';
import { useToast } from '../hooks/useToast';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, ArcElement, Tooltip, Legend
} from 'chart.js';
import {
  useWatchlist, useWatchlistDetail, useAlerts, useUserInfo,
  usePortfolio, useStockPrices, useSocialLinks,
} from '../hooks/useQueries';
import { uploadProfileImage } from '../api/profileApi';
import { formatShortDate } from '../utils/dateUtils';
import NicknameModal from './profile/NicknameModal';
import AccountTab from './profile/AccountTab';
import WatchlistTab from './profile/WatchlistTab';
import RateChartTab from './profile/RateChartTab';
import AlertsTab from './profile/AlertsTab';
import PortfolioTab from './profile/PortfolioTab';
import AiTab from './profile/AiTab';
import styles from '../styles/pages/ProfilePage.module.css';
import utils from '../styles/inline-utils.module.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const TABS = ['계정 정보', '즐겨찾기', '수익률 차트', '알림 관리', '포트폴리오', 'AI 분석'];

/* ── 컴포넌트 ────────────────────────────────── */
export default function ProfilePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const fileRef = useRef(null);

  /* ── React Query 데이터 ── */
  const { data: userInfo, refetch: refetchUserInfo }  = useUserInfo();
  const { data: socialLinks = [] }  = useSocialLinks();
  const { data: watchlistIds = [] } = useWatchlist();
  const { data: watchlist = [] }    = useWatchlistDetail();
  const { data: alerts = [] }       = useAlerts();
  const { data: portfolio = [] }    = usePortfolio();
  const { data: stockPrices = [] }  = useStockPrices();

  const email = userInfo?.email || localStorage.getItem('userEmail') || '';

  const provider  = localStorage.getItem('provider') || '';
  const isGoogle  = provider === 'google';
  const isKakao   = email.startsWith('kakao_') || provider === 'kakao';
  const isSocial  = isKakao || isGoogle;

  const currentProvider = provider;
  const loginMethod = currentProvider === 'google' ? 'Google' : currentProvider === 'kakao' ? '카카오' : '이메일';
  const roleLabel   = isSocial ? '소셜 회원' : '일반 회원';
  const roleClass   = isSocial ? 'google' : 'normal';

  const [activeTab, setActiveTab] = useState('계정 정보');
  const [nickname, setNickname]   = useState('');
  const [avatar, setAvatar]       = useState(localStorage.getItem('userAvatar') || '');

  useEffect(() => {
    if (userInfo?.nickname) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setNickname(userInfo.nickname);
    }
  }, [userInfo]);

  const displayName = nickname || (isSocial ? '소셜 사용자' : email);
  const avatarClass = currentProvider === 'kakao' ? 'kakao' : currentProvider === 'google' ? 'google' : '';

  const [nickModalOpen, setNickModalOpen] = useState(false);

  const [avatarPreview, setAvatarPreview]   = useState('');
  const [avatarFile, setAvatarFile]           = useState(null);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  const watchCount = watchlistIds.length;
  const joinDate   = userInfo?.createdAt || '';

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    const reader = new FileReader();
    reader.onload = (ev) => {
      setAvatarPreview(ev.target.result);
      setAvatarModalOpen(true);
    };
    setAvatarFile(file);
    reader.readAsDataURL(file);
  };

  const handleAvatarConfirm = async () => {
    if (!avatarFile) return;
    try {
        const imageUrl = await uploadProfileImage(avatarFile);
        setAvatar(imageUrl);
        localStorage.setItem('userAvatar', imageUrl);
        setAvatarModalOpen(false);
        setAvatarPreview('');
        setAvatarFile(null);
    } catch (err) {
        showToast(err.response?.data?.message || '이미지 업로드에 실패했습니다.', 'error');
    }
  };
  const handleAvatarCancel = () => {
    setAvatarModalOpen(false);
    setAvatarPreview('');
  };

  const handleNicknameChanged = (newNickname) => {
    setNickname(newNickname);
    refetchUserInfo();
    setNickModalOpen(false);
  };

  return (
    <div>
      <div className={styles['profile-page']}>

        {/* ── 아바타 미리보기 모달 ── */}
        {avatarModalOpen && (
          <div className={styles['profile-modal-overlay']} onClick={handleAvatarCancel}>
            <div className={styles['profile-modal']} onClick={e => e.stopPropagation()}>
              <div className={styles['profile-modal-header']}>
                <h3 className={styles['profile-modal-title']}>프로필 사진 변경</h3>
                <button className={styles['profile-modal-close']} onClick={handleAvatarCancel}>✕</button>
              </div>
              <div className={`${styles['profile-modal-body']} ${utils['text-center']}`}>
                <img
                  src={avatarPreview}
                  alt="preview"
                  className={utils['avatar-preview']}
                />
                <p className={utils['avatar-preview-caption']}>
                  이 사진으로 변경하시겠습니까?
                </p>
              </div>
              <div className={styles['profile-modal-footer']}>
                <button className="btn btn-outline" onClick={handleAvatarCancel}>취소</button>
                <button className="btn btn-primary" onClick={handleAvatarConfirm}>변경완료</button>
              </div>
            </div>
          </div>
        )}

        {/* ── 닉네임 변경 모달 ── */}
        {nickModalOpen && (
          <NicknameModal onClose={() => setNickModalOpen(false)} onChanged={handleNicknameChanged} />
        )}

        {/* 페이지 헤더 */}
        <div className={styles['profile-page-header']}>
          <button className={styles['btn-back']} onClick={() => navigate('/')}>← 대시보드</button>
          <h2 className={styles['profile-page-title']}>내 프로필</h2>
        </div>

        {/* 프로필 상단 카드 */}
        <div className={styles['profile-top-card']}>
          <div className={styles['profile-info-row']}>
            <div className={styles['profile-avatar-wrap']} onClick={() => fileRef.current?.click()}>
              <div className={`${styles['profile-avatar']} ${avatarClass ? styles[avatarClass] : ''}`}>
                {avatar
                  ? <img src={avatar} alt="avatar" />
                  : (currentProvider === 'google' ? 'G' : currentProvider === 'kakao' ? 'K' : displayName.charAt(0).toUpperCase())}
              </div>
              <div className={styles['profile-avatar-edit-btn']}>✏</div>
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className={utils['hidden-input']} onChange={handleAvatarChange} />

            <div className={styles['profile-meta']}>
              <div className={styles['profile-nickname-row']}>
                <span className={styles['profile-nickname-display']}>{displayName}</span>
                <button className={styles['btn-nickname-change']} onClick={() => setNickModalOpen(true)}>변경하기</button>
              </div>
              <span className={`${styles['role-badge']} ${styles[roleClass]}`}>{roleLabel}</span>
            </div>
          </div>
        </div>

        {/* 통계 카드 */}
        <div className={styles['profile-stats']}>
          <div className={styles['profile-stat-card']}>
            <div className={styles['profile-stat-value']}>{watchCount}</div>
            <div className={styles['profile-stat-label']}>즐겨찾기 종목</div>
          </div>
          <div className={styles['profile-stat-card']}>
            <div className={styles['profile-stat-value']}>{loginMethod}</div>
            <div className={styles['profile-stat-label']}>로그인 방식</div>
          </div>
          <div className={styles['profile-stat-card']}>
            <div className={`${styles['profile-stat-value']} ${styles['profile-stat-value--date']}`}>{formatShortDate(joinDate)}</div>
            <div className={styles['profile-stat-label']}>가입일</div>
          </div>
        </div>

        {/* 탭 네비게이션 */}
        <div className={styles['profile-tabs']}>
          {TABS.map(t => (
            <button
              key={t}
              className={`${styles['profile-tab-btn']} ${activeTab === t ? styles.active : ''}`}
              onClick={() => setActiveTab(t)}>
              {t}
            </button>
          ))}
        </div>

        {/* 탭 컨텐츠 */}
        <div className={styles['profile-tab-content']}>

          {activeTab === '계정 정보' && (
            <AccountTab email={email} isSocial={isSocial} socialLinks={socialLinks} />
          )}
          {activeTab === '즐겨찾기' && <WatchlistTab watchlist={watchlist} />}
          {activeTab === '수익률 차트' && <RateChartTab watchlist={watchlist} />}
          {activeTab === '알림 관리' && <AlertsTab alerts={alerts} />}
          {activeTab === '포트폴리오' && <PortfolioTab portfolio={portfolio} stockPrices={stockPrices} />}
          {activeTab === 'AI 분석' && <AiTab portfolio={portfolio} stockPrices={stockPrices} />}

        </div>
      </div>
    </div>
  );
}
