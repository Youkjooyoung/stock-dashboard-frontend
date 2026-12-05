import { useState } from 'react';
import api from '../../api/axiosInstance';
import styles from '../../styles/pages/ProfilePage.module.css';

const NICK_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000; // 30일

function validateNickname(name) {
  if (!name.trim()) return '닉네임을 입력해 주세요.';
  if (/[!@#$%^&*()\-_=+[\]{};':"\\|,.<>/?~`]/.test(name))
    return '특수문자는 사용할 수 없어요.';
  if (!/^[가-힣a-zA-Z0-9]+$/.test(name))
    return '한글, 영문, 숫자만 사용 가능해요.';
  if (/^[가-힣]+$/.test(name)) {
    if (name.length < 2 || name.length > 8) return '한글만 사용 시 2~8자여야 해요.';
  } else {
    if (name.length < 4 || name.length > 8) return '영문·한글·숫자 혼합 시 4~8자여야 해요.';
  }
  return null;
}

function getCooldownDays() {
  const last = localStorage.getItem('nicknameLastChanged');
  if (!last) return 0;
  const diff = Date.now() - new Date(last).getTime();
  const days = Math.ceil((NICK_COOLDOWN_MS - diff) / 86400000);
  return days > 0 ? days : 0;
}

/** 닉네임 변경 모달. 열릴 때마다 새로 마운트되어 입력값이 초기화된다. */
export default function NicknameModal({ onClose, onChanged }) {
  const initialDays = getCooldownDays();
  const [nickModalInput, setNickModalInput]     = useState('');
  const [nickModalMsg, setNickModalMsg]         = useState(initialDays > 0 ? `닉네임은 ${initialDays}일 후에 변경 가능해요.` : '');
  const [nickModalMsgType, setNickModalMsgType] = useState(initialDays > 0 ? 'error' : '');
  const [nickDupOk, setNickDupOk]               = useState(false);

  const handleNickInputChange = (val) => {
    setNickModalInput(val);
    setNickDupOk(false);
    setNickModalMsg('');
    setNickModalMsgType('');
  };

  const handleCheckDuplicate = async () => {
    const err = validateNickname(nickModalInput.trim());
    if (err) { setNickModalMsg(err); setNickModalMsgType('error'); return; }
    try {
      const res = await api.get(`/user/nickname/check?nickname=${encodeURIComponent(nickModalInput.trim())}`);
      if (res.data.available) {
        setNickModalMsg('사용 가능한 닉네임이에요.');
        setNickModalMsgType('success');
        setNickDupOk(true);
      } else {
        setNickModalMsg('이미 사용 중인 닉네임이에요.');
        setNickModalMsgType('error');
        setNickDupOk(false);
      }
    } catch (err) {
      setNickModalMsg(err.response?.data?.message || '중복 확인 중 오류가 발생했어요.');
      setNickModalMsgType('error');
    }
  };

  const handleConfirmNickname = async () => {
    if (!nickDupOk) { setNickModalMsg('중복 확인를 먼저 진행해 주세요.'); setNickModalMsgType('error'); return; }
    if (getCooldownDays() > 0) return;
    if (!window.confirm('닉네임을 바꿀까요?')) return;
    try {
      await api.put('/user/nickname', { nickname: nickModalInput.trim() });
      localStorage.setItem('nicknameLastChanged', new Date().toISOString());
      onChanged(nickModalInput.trim());
    } catch (err) {
      setNickModalMsg(err.response?.data?.message || '변경에 실패했어요.');
      setNickModalMsgType('error');
    }
  };

  const cooldownDays = getCooldownDays();

  return (
    <div className={styles['profile-modal-overlay']} onClick={onClose}>
      <div
        className={styles['profile-modal']}
        role="dialog"
        aria-modal="true"
        aria-labelledby="nick-modal-title"
        onClick={e => e.stopPropagation()}
        onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
      >
        <div className={styles['profile-modal-header']}>
          <h3 id="nick-modal-title" className={styles['profile-modal-title']}>닉네임 변경</h3>
          <button type="button" className={styles['profile-modal-close']} onClick={onClose} aria-label="닫기">✕</button>
        </div>

        <div className={styles['profile-modal-body']}>
          {cooldownDays > 0 ? (
            <p className={styles['nick-cooldown-msg']}>
              닉네임은 <strong>{cooldownDays}일</strong> 뒤에 바꿀 수 있어요.<br/>
              <span className={styles['nick-cooldown-sub']}>닉네임은 바꾼 뒤 30일 동안 다시 바꿀 수 없어요.</span>
            </p>
          ) : (
            <>
              <div className={styles['nick-modal-input-row']}>
                <input
                  className="form-input"
                  aria-label="새 닉네임"
                  aria-describedby="nick-modal-hint"
                  autoFocus
                  placeholder="새 닉네임 입력"
                  value={nickModalInput}
                  onChange={e => handleNickInputChange(e.target.value)}
                  maxLength={8}
                  onKeyDown={e => e.key === 'Enter' && handleCheckDuplicate()}
                />
                <button type="button" className={styles['btn-check-dup']} onClick={handleCheckDuplicate}>
                  중복 확인
                </button>
              </div>
              <p id="nick-modal-hint" className={styles['nick-modal-hint']}>
                한글만: 2~8자 &nbsp;|&nbsp; 영문·한글·숫자 혼합: 4~8자 &nbsp;|&nbsp; 특수문자 불가
              </p>
              {nickModalMsg && (
                <p className={`${styles['nick-modal-msg']} ${nickModalMsgType ? styles[nickModalMsgType] : ''}`} role="status">{nickModalMsg}</p>
              )}
            </>
          )}
        </div>

        <div className={styles['profile-modal-footer']}>
          <button type="button" className="btn btn-outline" onClick={onClose}>취소</button>
          {cooldownDays === 0 && (
            <button
              className="btn btn-primary"
              onClick={handleConfirmNickname}
              disabled={!nickDupOk}>
              변경완료
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
