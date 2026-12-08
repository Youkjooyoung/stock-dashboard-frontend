import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api, { serverMessage } from '../../api/axiosInstance';
import useAuthStore from '../../store/authStore';
import { useUnlinkSocial } from '../../hooks/useQueries';
import IdentityVerifyModal from '../../components/IdentityVerifyModal';
import Modal from '../../components/Modal';
import { isReplacementEmail } from '../../utils/socialEmail';
import { useToast } from '../../hooks/useToast';
import styles from '../../styles/pages/ProfilePage.module.css';
import section from '../../styles/pages/SectionPage.module.css';
import utils from '../../styles/inline-utils.module.css';

// 연동 완료·해제 확인 문구용(서버 provider 값은 소문자로 바꿔 찾는다)
const SOCIAL_LABELS = { kakao: '카카오', google: '구글', naver: '네이버' };

/** 계정 정보: 기본 정보 탭의 로그인·보안(비밀번호 변경)·회원 탈퇴 카드(본인인증 포함)와 소셜 연동 탭. */
export default function AccountTab({ email, socialLinks, section: active }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuthStore();
  const unlinkSocialMutation = useUnlinkSocial();
  const { showToast } = useToast();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteReason, setDeleteReason]       = useState('');
  const [deleteMsg, setDeleteMsg]             = useState('');
  const [deleteVerifyToken, setDeleteVerifyToken] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [identityModalOpen, setIdentityModalOpen] = useState(false);
  const [identityPurpose, setIdentityPurpose]     = useState('');

  const kakaoLink  = socialLinks.find(s => s.provider === 'KAKAO');
  const googleLink = socialLinks.find(s => s.provider === 'GOOGLE');
  const naverLink  = socialLinks.find(s => s.provider === 'NAVER');
  const [socialMsg, setSocialMsg]     = useState('');
  const [socialMsgType, setSocialMsgType] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('linked')) {
      const p = params.get('linked');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSocialMsg(`${SOCIAL_LABELS[p.toLowerCase()] || '소셜'} 계정 연동이 완료되었습니다.`);
      setSocialMsgType('success');
    } else if (params.get('linkError')) {
      setSocialMsg(location.state?.linkError || '소셜 계정 연동에 실패했습니다.');
      setSocialMsgType('error');
    }
  }, [location.search, location.state?.linkError]);

  // 토큰을 URL 에 싣지 않는다. 서버가 일회용 state 를 붙인 소셜 로그인 주소를 돌려준다.
  const startSocialLink = async (provider) => {
    try {
      const { data } = await api.post(`/auth/link/${provider}/start`);
      window.location.href = data.url;
    } catch (err) {
      setSocialMsg(serverMessage(err) || '소셜 계정 연동을 시작하지 못했습니다. 잠시 후 다시 시도해 주십시오.');
      setSocialMsgType('error');
    }
  };

  const handleLinkKakao = () => startSocialLink('kakao');

  const handleLinkGoogle = () => startSocialLink('google');

  const handleLinkNaver = () => startSocialLink('naver');

  const handleUnlinkSocial = async (provider) => {
    if (!window.confirm(`${SOCIAL_LABELS[provider.toLowerCase()]} 연동을 해제하시겠습니까?`)) return;
    try {
      await unlinkSocialMutation.mutateAsync(provider);
      setSocialMsg('연동이 해제되었습니다.'); setSocialMsgType('success');
    } catch (err) {
      setSocialMsg(serverMessage(err) || '연동 해제에 실패했습니다.'); setSocialMsgType('error');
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
    if (!deleteReason.trim()) { setDeleteMsg('탈퇴 사유를 입력해 주십시오.'); return; }
    if (deleting) return;
    setDeleting(true);
    try {
      await api.delete('/user/account', {
        data: { verifyToken: deleteVerifyToken, deleteReason: deleteReason }
      });
      showToast('탈퇴 처리되었습니다. 14일 안에 본인인증으로 계정을 되살릴 수 있습니다.', 'success');
      logout();
      navigate('/login');
    } catch (err) {
      setDeleteMsg(serverMessage(err) || '탈퇴 처리 중 오류가 발생했습니다.');
      setDeleting(false);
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
        // 바깥 클릭으로는 닫지 않는다(실수로 닫으면 본인인증을 다시 해야 함). 취소·✕·Esc 로만 닫는다.
        <Modal
          title="회원 탈퇴"
          danger
          closeOnOverlay={false}
          busy={deleting}
          onClose={() => setDeleteModalOpen(false)}
          footer={<>
            <button type="button" className="btn btn-outline" onClick={() => setDeleteModalOpen(false)} disabled={deleting}>취소</button>
            <button type="button" className="btn btn-danger" onClick={handleDeleteAccount} disabled={deleting}>
              {deleting ? '처리 중…' : '탈퇴 확인'}
            </button>
          </>}>
          <p className={styles['delete-modal-desc']}>
            탈퇴 후 <strong>14일간 보류 상태</strong>로 두었다가 영구 삭제합니다.<br/>
            14일 안에는 본인인증으로 계정을 되살릴 수 있습니다.
          </p>
          <div className={utils['section-mt-14']}>
            <label htmlFor="delete-reason" className={`form-label ${utils['label-block']}`}>탈퇴 사유</label>
            <textarea
              id="delete-reason"
              autoFocus
              className={`form-input ${utils['delete-textarea']}`}
              placeholder="탈퇴 사유를 입력해 주십시오"
              value={deleteReason}
              onChange={e => { setDeleteReason(e.target.value); setDeleteMsg(''); }}
              rows={3}
            />
          </div>
          {deleteMsg && <p className={`${styles['nick-modal-msg']} ${styles.error}`} role="alert">{deleteMsg}</p>}
        </Modal>
      )}

      {active === 'profile' && (
      <section id="security" className={section.card}>
        <h2 className={section.cardTitle}>로그인 · 보안</h2>
        <div className={section.row}>
          <div>
            <p className={section.rowTitle}>이메일</p>
            <p className={section.rowDesc}>{isReplacementEmail(email) ? '소셜 가입 계정' : email}</p>
          </div>
        </div>
        <div className={section.row}>
          <div>
            <p className={section.rowTitle}>비밀번호</p>
            <p className={section.rowDesc}>변경하려면 휴대폰 본인인증이 필요합니다.</p>
          </div>
          <button type="button" className={`${section.btn} ${section.btnPrimary}`} onClick={handleIdentityVerifyForPw}>비밀번호 변경</button>
        </div>
      </section>
      )}

      {active === 'social' && (
      <section id="social" className={section.card}>
        <h2 className={section.cardTitle}>소셜 계정 연동</h2>
        <p className={section.rowDesc}>연동하면 다음부터 카카오·구글·네이버로도 이 계정에 로그인할 수 있습니다.</p>
        {socialMsg && (
          <p className={`${styles['social-msg']} ${styles[socialMsgType]}`}>{socialMsg}</p>
        )}
        <div className={section.row}>
          <div className={styles['social-row-left']}>
            <span className={`${styles['social-icon']} ${styles['social-icon-kakao']}`}>
              <svg viewBox="0 0 24 24" fill="#3C1E1E">
                <path d="M12 3C6.477 3 2 6.477 2 10.8c0 2.7 1.7 5.08 4.27 6.48L5.2 21l4.87-2.56C10.63 18.6 11.31 18.6 12 18.6c5.523 0 10-3.477 10-7.8S17.523 3 12 3z"/>
              </svg>
            </span>
            <span className={styles['social-name']}>카카오</span>
            {kakaoLink
              ? <span className={styles['social-status-linked']}>● 연동됨</span>
              : <span className={styles['social-status-unlinked']}>연동 안 됨</span>}
            {kakaoLink && (
              <span className={styles['social-email']}>{kakaoLink.providerEmail}</span>
            )}
          </div>
          {kakaoLink
            ? <button type="button" className={section.btn} onClick={() => handleUnlinkSocial('KAKAO')}>해제</button>
            : <button type="button" className={section.btn} onClick={handleLinkKakao}>연동하기</button>}
        </div>
        <div className={section.row}>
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
              : <span className={styles['social-status-unlinked']}>연동 안 됨</span>}
            {googleLink && (
              <span className={styles['social-email']}>{googleLink.providerEmail}</span>
            )}
          </div>
          {googleLink
            ? <button type="button" className={section.btn} onClick={() => handleUnlinkSocial('GOOGLE')}>해제</button>
            : <button type="button" className={section.btn} onClick={handleLinkGoogle}>연동하기</button>}
        </div>
        <div className={section.row}>
          <div className={styles['social-row-left']}>
            <span className={`${styles['social-icon']} ${styles['social-icon-naver']}`} aria-hidden="true">N</span>
            <span className={styles['social-name']}>네이버</span>
            {naverLink
              ? <span className={styles['social-status-linked']}>● 연동됨</span>
              : <span className={styles['social-status-unlinked']}>연동 안 됨</span>}
            {naverLink && (
              <span className={styles['social-email']}>{naverLink.providerEmail}</span>
            )}
          </div>
          {naverLink
            ? <button type="button" className={section.btn} onClick={() => handleUnlinkSocial('NAVER')}>해제</button>
            : <button type="button" className={section.btn} onClick={handleLinkNaver}>연동하기</button>}
        </div>
      </section>
      )}

      {active === 'profile' && (
      <section id="leave" className={`${section.card} ${section.row}`}>
        <div>
          <h2 className={section.cardTitle}>회원 탈퇴</h2>
          <p className={section.rowDesc}>탈퇴하면 2주 동안 보류된 뒤 개인정보가 삭제됩니다. 보류 중에는 본인인증으로 되살릴 수 있습니다.</p>
        </div>
        <button type="button" className={`${section.btn} ${section.btnDanger}`} onClick={handleIdentityVerifyForDelete}>회원 탈퇴</button>
      </section>
      )}
    </>
  );
}
