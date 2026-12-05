import { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useToast } from '../hooks/useToast';
import { useWatchlist, useUserInfo, useSocialLinks, usePortfolio, useAlerts } from '../hooks/useQueries';
import { uploadProfileImage } from '../api/profileApi';
import { formatShortDate } from '../utils/dateUtils';
import NicknameModal from './profile/NicknameModal';
import { RouteLoading } from '../components/PageState';
import AccountTab from './profile/AccountTab';
import AiSettingsTab from './profile/AiSettingsTab';
import InquiryTab from './profile/InquiryTab';
import styles from '../styles/pages/ProfilePage.module.css';
import section from '../styles/pages/SectionPage.module.css';
import utils from '../styles/inline-utils.module.css';

// 왼쪽 탭. 소셜 연동을 마치고 돌아오면(?linked / ?linkError) 결과가 보이게 소셜 탭을 연다.
const SECTIONS = [
  { id: 'profile',  label: '기본 정보' },
  { id: 'security', label: '로그인 · 보안' },
  { id: 'social',   label: '소셜 계정 연동' },
  { id: 'ai',       label: 'AI 사용' },
  { id: 'inquiry',  label: '1:1 문의' },
  { id: 'leave',    label: '회원 탈퇴' },
];

/* ── 컴포넌트 ────────────────────────────────── */
export default function ProfilePage() {
  const { showToast } = useToast();
  const fileRef = useRef(null);
  const location = useLocation();
  const sectionFromUrl = (search) => {
    const params = new URLSearchParams(search);
    if (params.has('linked') || params.has('linkError')) return 'social';
    return SECTIONS.some(s => s.id === params.get('section')) ? params.get('section') : null;
  };
  const [activeSection, setActiveSection] = useState(() => sectionFromUrl(location.search) || 'profile');
  // 계정 설정을 보고 있을 때 헤더 알림에서 '?section=inquiry'로 오면 그 탭으로 바꾼다.
  const [prevSearch, setPrevSearch] = useState(location.search);
  if (location.search !== prevSearch) {
    setPrevSearch(location.search);
    const next = sectionFromUrl(location.search);
    if (next) setActiveSection(next);
  }

  /* ── React Query 데이터 ── */
  const { data: userInfo, isLoading: userLoading, refetch: refetchUserInfo }  = useUserInfo();
  const { data: socialLinks = [] }  = useSocialLinks();
  const { data: watchlistIds = [] } = useWatchlist();
  const { data: portfolio = [] }    = usePortfolio();
  const { data: alerts = [] }       = useAlerts();

  const email = userInfo?.email || localStorage.getItem('userEmail') || '';

  const provider  = localStorage.getItem('provider') || '';
  const isGoogle  = provider === 'google';
  const isKakao   = email.startsWith('kakao_') || provider === 'kakao';
  const isSocial  = isKakao || isGoogle;

  const currentProvider = provider;
  const loginMethod = currentProvider === 'google' ? 'Google' : currentProvider === 'kakao' ? '카카오' : '이메일';
  const roleLabel   = isSocial ? '소셜 회원' : '일반 회원';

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
  const [avatarUploading, setAvatarUploading] = useState(false);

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
    if (!avatarFile || avatarUploading) return;
    setAvatarUploading(true);
    try {
        const imageUrl = await uploadProfileImage(avatarFile);
        setAvatar(imageUrl);
        localStorage.setItem('userAvatar', imageUrl);
        setAvatarModalOpen(false);
        setAvatarPreview('');
        setAvatarFile(null);
        setAvatarUploading(false);
        showToast('프로필 사진을 바꿨어요.', 'success');
    } catch (err) {
        setAvatarUploading(false);
        showToast(err.response?.data?.message || '이미지 업로드에 실패했어요.', 'error');
    }
  };
  const handleAvatarCancel = () => {
    if (avatarUploading) return;
    setAvatarModalOpen(false);
    setAvatarPreview('');
  };

  const handleNicknameChanged = (newNickname) => {
    setNickname(newNickname);
    refetchUserInfo();
    setNickModalOpen(false);
  };

  // 불러오기 전에는 '0개'·임시 이메일이 잠깐 보이지 않게 한다.
  if (userLoading) return <RouteLoading label="계정 정보를 불러오는 중이에요." />;

  return (
    <div>
      <div className={section.page}>

        {/* ── 아바타 미리보기 모달 ── */}
        {avatarModalOpen && (
          <div className={styles['profile-modal-overlay']} onClick={handleAvatarCancel}>
            <div
              className={styles['profile-modal']}
              role="dialog"
              aria-modal="true"
              aria-labelledby="avatar-modal-title"
              onClick={e => e.stopPropagation()}
              onKeyDown={e => { if (e.key === 'Escape') handleAvatarCancel(); }}
            >
              <div className={styles['profile-modal-header']}>
                <h3 id="avatar-modal-title" className={styles['profile-modal-title']}>프로필 사진 변경</h3>
                <button type="button" className={styles['profile-modal-close']} onClick={handleAvatarCancel} aria-label="닫기" disabled={avatarUploading}>✕</button>
              </div>
              <div className={`${styles['profile-modal-body']} ${utils['text-center']}`}>
                <img
                  src={avatarPreview}
                  alt="새 프로필 사진 미리보기"
                  className={utils['avatar-preview']}
                />
                <p className={utils['avatar-preview-caption']}>
                  이 사진으로 바꿀까요?
                </p>
              </div>
              <div className={styles['profile-modal-footer']}>
                <button type="button" className="btn btn-outline" onClick={handleAvatarCancel} disabled={avatarUploading}>취소</button>
                <button type="button" className="btn btn-primary" onClick={handleAvatarConfirm} disabled={avatarUploading} autoFocus>
                  {avatarUploading ? '올리는 중…' : '바꾸기'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── 닉네임 변경 모달 ── */}
        {nickModalOpen && (
          <NicknameModal onClose={() => setNickModalOpen(false)} onChanged={handleNicknameChanged} />
        )}

        <h1 className={section.title}>계정 설정</h1>

        <div className={section.settings}>
          <nav className={section.settingsNav} aria-label="설정 항목">
            {SECTIONS.map(s => (
              <button
                key={s.id}
                type="button"
                aria-current={activeSection === s.id ? 'page' : undefined}
                onClick={() => setActiveSection(s.id)}>
                {s.label}
              </button>
            ))}
          </nav>

          <div className={section.settingsMain}>
            {activeSection === 'profile' && (
            <section id="profile" className={section.card}>
              <h2 className={section.cardTitle}>기본 정보</h2>
              <div className={section.identity}>
                <button type="button" className={styles['profile-avatar-wrap']} onClick={() => fileRef.current?.click()} aria-label="프로필 사진 변경">
                  <div className={`${styles['profile-avatar']} ${avatarClass ? styles[avatarClass] : ''}`}>
                    {avatar
                      ? <img src={avatar} alt="" />
                      : (currentProvider === 'google' ? 'G' : currentProvider === 'kakao' ? 'K' : displayName.charAt(0).toUpperCase())}
                  </div>
                  <span className={styles['profile-avatar-edit-btn']} aria-hidden="true">✏</span>
                </button>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className={utils['hidden-input']} onChange={handleAvatarChange} />
                <div className={section.identityText}>
                  <p className={section.identityName}>{displayName}</p>
                  <p className={section.rowDesc}>{loginMethod} 로그인 · {formatShortDate(joinDate)} 가입 · {roleLabel}</p>
                </div>
                <button type="button" className={section.btn} onClick={() => setNickModalOpen(true)}>닉네임 변경</button>
              </div>
              <dl className={section.stats}>
                <div><dt>관심종목</dt><dd>{watchCount}개</dd></div>
                <div><dt>포트폴리오 종목</dt><dd>{portfolio.length}개</dd></div>
                <div><dt>목표가 알림</dt><dd>{alerts.length}개</dd></div>
              </dl>
            </section>
            )}

            <AccountTab email={email} socialLinks={socialLinks} section={activeSection} />
            {activeSection === 'ai' && <AiSettingsTab />}
            {activeSection === 'inquiry' && <InquiryTab />}
          </div>
        </div>
      </div>
    </div>
  );
}
