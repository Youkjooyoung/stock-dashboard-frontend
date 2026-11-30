import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../api/axiosInstance';
import useAuthStore from '../../store/authStore';
import { useUnlinkSocial } from '../../hooks/useQueries';
import IdentityVerifyModal from '../../components/IdentityVerifyModal';
import styles from '../../styles/pages/ProfilePage.module.css';
import utils from '../../styles/inline-utils.module.css';

/** 계정 정보 탭: 계정 정보, 소셜 연동, 비밀번호 변경·회원 탈퇴(본인인증 포함). */
export default function AccountTab({ email, isSocial, socialLinks }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuthStore();
  const unlinkSocialMutation = useUnlinkSocial();

  const isKakaoOnlyEmail = email.startsWith('kakao_') || email.startsWith('google_');

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteReason, setDeleteReason]       = useState('');
  const [deleteMsg, setDeleteMsg]             = useState('');
  const [deleteVerifyToken, setDeleteVerifyToken] = useState('');
  const [identityModalOpen, setIdentityModalOpen] = useState(false);
  const [identityPurpose, setIdentityPurpose]     = useState('');

  const kakaoLink  = socialLinks.find(s => s.provider === 'KAKAO');
  const googleLink = socialLinks.find(s => s.provider === 'GOOGLE');
  const [socialMsg, setSocialMsg]     = useState('');
  const [socialMsgType, setSocialMsgType] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('linked')) {
      const p = params.get('linked');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSocialMsg(`${p === 'kakao' ? '카카오' : '구글'} 계정 연동이 완료됐습니다.`);
      setSocialMsgType('success');
    } else if (params.get('linkError')) {
      setSocialMsg('소셜 계정 연동에 실패했습니다.');
      setSocialMsgType('error');
    }
  }, [location.search]);

  // 토큰을 URL 에 싣지 않는다. 서버가 일회용 state 를 붙인 소셜 로그인 주소를 돌려준다.
  const startSocialLink = async (provider) => {
    try {
      const { data } = await api.post(`/auth/link/${provider}/start`);
      window.location.href = data.url;
    } catch {
      setSocialMsg('소셜 계정 연동을 시작하지 못했습니다. 잠시 후 다시 시도해주세요.');
      setSocialMsgType('error');
    }
  };

  const handleLinkKakao = () => startSocialLink('kakao');

  const handleLinkGoogle = () => startSocialLink('google');

  const handleUnlinkSocial = async (provider) => {
    if (!window.confirm(`${provider === 'KAKAO' ? '카카오' : '구글'} 연동을 해제하시겠습니까?`)) return;
    try {
      await unlinkSocialMutation.mutateAsync(provider);
      setSocialMsg('연동이 해제됐습니다.'); setSocialMsgType('success');
    } catch {
      setSocialMsg('연동 해제에 실패했습니다.'); setSocialMsgType('error');
    }
  };

  const handleIdentityVerifyForPw = () => {
    setIdentityPurpose('password');
    setIdentityModalOpen(true);
  };

  const handleIdentityVerifyForDelete = () => {
    setIdentityPurpose('delete');
    setIdentityModalOpen(true);
  };

  const handleIdentityVerified = (verifyToken) => {
    setIdentityModalOpen(false);
    if (identityPurpose === 'password') {
      navigate('/change-password', { state: { verifyToken } });
    } else if (identityPurpose === 'delete') {
      setDeleteVerifyToken(verifyToken);
      setDeleteReason('');
      setDeleteMsg('');
      setDeleteModalOpen(true);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteReason.trim()) { setDeleteMsg('탈퇴 사유를 입력해주세요.'); return; }
    try {
      await api.delete('/user/account', {
        data: { verifyToken: deleteVerifyToken, deleteReason: deleteReason }
      });
      logout();
      navigate('/login');
    } catch (err) {
      setDeleteMsg(err.response?.data?.message || '탈퇴 처리 중 오류가 발생했습니다.');
    }
  };

  return (
    <>
      {/* ── 본인인증 모달 ── */}
      {identityModalOpen && (
        <IdentityVerifyModal
          title={identityPurpose === 'password' ? '비밀번호 변경 본인인증' : '회원 탈퇴 본인인증'}
          description={identityPurpose === 'password'
            ? '비밀번호 변경을 위해 본인인증이 필요합니다.'
            : '회원 탈퇴를 위해 본인인증이 필요합니다.'}
          onVerified={handleIdentityVerified}
          onClose={() => setIdentityModalOpen(false)}
        />
      )}

      {/* ── 회원탈퇴 모달 (본인인증 완료 후) ── */}
      {deleteModalOpen && (
        <div className={styles['profile-modal-overlay']} onClick={() => setDeleteModalOpen(false)}>
          <div className={styles['profile-modal']} onClick={e => e.stopPropagation()}>
            <div className={styles['profile-modal-header']}>
              <h3 className={`${styles['profile-modal-title']} ${styles['profile-modal-title--danger']}`}>회원 탈퇴</h3>
              <button className={styles['profile-modal-close']} onClick={() => setDeleteModalOpen(false)}>✕</button>
            </div>

            <div className={styles['profile-modal-body']}>
              <p className={styles['delete-modal-desc']}>
                탈퇴 후 <strong>2주간 보류 상태</strong>로 유지되며, 이후 영구 삭제됩니다.<br/>
                2주 내 재가입 시 계정을 복구할 수 있습니다.
              </p>
              <div className={utils['section-mt-14']}>
                <label className={`form-label ${utils['label-block']}`}>탈퇴 사유</label>
                <textarea
                  className={`form-input ${utils['delete-textarea']}`}
                  placeholder="탈퇴 사유를 입력해주세요"
                  value={deleteReason}
                  onChange={e => { setDeleteReason(e.target.value); setDeleteMsg(''); }}
                  rows={3}
                />
              </div>
              {deleteMsg && <p className={`${styles['nick-modal-msg']} ${styles.error}`}>{deleteMsg}</p>}
            </div>

            <div className={styles['profile-modal-footer']}>
              <button className="btn btn-outline" onClick={() => setDeleteModalOpen(false)}>취소</button>
              <button className="btn btn-danger" onClick={handleDeleteAccount}>탈퇴 확인</button>
            </div>
          </div>
        </div>
      )}

      <div className={styles['account-layout']}>

        {/* 왼쪽: 계정 정보 + 소셜 연동 */}
        <div className={styles['account-left']}>
          <div className="section-title">계정 정보</div>
          <div className={styles['info-row']}>
            <span className={styles['info-key']}>이메일</span>
            <span className={styles['info-val']}>{isKakaoOnlyEmail ? '소셜 가입 계정' : email}</span>
          </div>
          <div className={styles['info-row']}>
            <span className={styles['info-key']}>계정 유형</span>
            <span className={styles['info-val']}>{isSocial ? '소셜 연동됨' : '자체 회원'}</span>
          </div>
          <div className={styles['info-row']}>
            <span className={styles['info-key']}>보안</span>
            <span className={`${styles['info-val']} ${styles.secure}`}>🔒 HTTPS 보안 접속</span>
          </div>

          <div className={styles['social-section']}>
            <div className={`section-title ${utils['section-mt-20']}`}>소셜 계정 연동</div>
            {socialMsg && (
              <p className={`${styles['social-msg']} ${styles[socialMsgType]}`}>{socialMsg}</p>
            )}
            <div className={styles['social-row']}>
              <div className={styles['social-row-left']}>
                <span className={`${styles['social-icon']} ${styles['social-icon-kakao']}`}>
                  <svg viewBox="0 0 24 24" fill="#3C1E1E">
                    <path d="M12 3C6.477 3 2 6.477 2 10.8c0 2.7 1.7 5.08 4.27 6.48L5.2 21l4.87-2.56C10.63 18.6 11.31 18.6 12 18.6c5.523 0 10-3.477 10-7.8S17.523 3 12 3z"/>
                  </svg>
                </span>
                <span className={styles['social-name']}>카카오</span>
                {kakaoLink
                  ? <span className={styles['social-status-linked']}>● 연동됨</span>
                  : <span className={styles['social-status-unlinked']}>미연동</span>}
                {kakaoLink && (
                  <span className={styles['social-email']}>{kakaoLink.providerEmail}</span>
                )}
              </div>
              {kakaoLink
                ? <button className={styles['btn-unlink']} onClick={() => handleUnlinkSocial('KAKAO')}>해제</button>
                : <button className={`${styles['btn-social-link']} ${styles['btn-social-link-kakao']}`} onClick={handleLinkKakao}>연동하기</button>}
            </div>
            <div className={styles['social-row']}>
              <div className={styles['social-row-left']}>
                <span className={`${styles['social-icon']} ${styles['social-icon-google']}`}>
                  <svg viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                </span>
                <span className={styles['social-name']}>구글</span>
                {googleLink
                  ? <span className={styles['social-status-linked']}>● 연동됨</span>
                  : <span className={styles['social-status-unlinked']}>미연동</span>}
                {googleLink && (
                  <span className={styles['social-email']}>{googleLink.providerEmail}</span>
                )}
              </div>
              {googleLink
                ? <button className={styles['btn-unlink']} onClick={() => handleUnlinkSocial('GOOGLE')}>해제</button>
                : <button className={`${styles['btn-social-link']} ${styles['btn-social-link-google']}`} onClick={handleLinkGoogle}>연동하기</button>}
            </div>
          </div>
        </div>

        {/* 오른쪽: 비밀번호 변경 버튼 + 회원 탈퇴 */}
        <div className={styles['account-right']}>
          <div className={styles['pw-section']}>
            <div className="section-title">비밀번호 변경</div>
            <p className={styles['pw-section-desc']}>본인인증 후 비밀번호를 변경할 수 있습니다.</p>
            <button
              className={styles['btn-change-pw']}
              onClick={handleIdentityVerifyForPw}>
              비밀번호 변경하기
            </button>
          </div>

          <div className={styles['danger-zone']}>
            <div className={styles['danger-zone-text']}>
              <p className={styles['danger-desc']}>탈퇴 후 2주간 보류 상태로 유지됩니다.</p>
            </div>
            <button className={styles['btn-delete']} onClick={handleIdentityVerifyForDelete}>회원 탈퇴</button>
          </div>
        </div>

      </div>
    </>
  );
}
