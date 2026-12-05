import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import AddressSearch from './AddressSearch';
import { useToast } from '../hooks/useToast';
import { validatePassword } from '../utils/password';
import styles from '../styles/components/SignupFormStep.toss.module.css';

const STRENGTH_LABELS = ['', '약함', '보통', '강함', '매우 강함'];

// 실제 가입 규칙(utils/password)을 다 채워야 '강함' 이상이 나온다(강함인데 거절되는 일이 없게).
function getPasswordStrength(pw) {
    if (!pw) return 0;
    if (validatePassword(pw)) {
        const met = [/[a-z]/, /[A-Z]/, /[0-9]/, /[!@#$%^&*]/].filter(r => r.test(pw)).length;
        return met >= 3 ? 2 : 1;
    }
    return pw.length >= 12 ? 4 : 3;
}

function validateEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

function validateNickname(name) {
    if (!name.trim()) return '닉네임을 입력해 주세요.';
    if (/[!@#$%^&*()\-_=+[\]{};':"\\|,.<>/?~`]/.test(name)) return '특수문자는 사용할 수 없어요.';
    if (!/^[가-힣a-zA-Z0-9]+$/.test(name)) return '한글, 영문, 숫자만 사용 가능해요.';
    if (/^[가-힣]+$/.test(name)) {
        if (name.length < 2 || name.length > 8) return '한글만 사용 시 2~8자여야 해요.';
    } else {
        if (name.length < 4 || name.length > 8) return '영문·한글·숫자 혼합 시 4~8자여야 해요.';
    }
    return null;
}

export default function SignupFormStep({ certInfo, onComplete }) {
    const navigate = useNavigate();
    const { showToast } = useToast();
    const [emailChecked, setEmailChecked] = useState(false);
    const [emailExists, setEmailExists]   = useState(false);
    const emailRef = useRef(''); // 중복 확인 응답이 올 때 입력칸의 최신 이메일
    const [errors, setErrors]             = useState({});
    const [form, setForm]                 = useState({
        email: '', password: '', passwordConfirm: '',
        nickname: '',
        address: '', addressDetail: '', agreedTerms: false,
    });
    const [loading, setLoading]   = useState(false);
    const [showPw, setShowPw]     = useState(false);
    const [showPwC, setShowPwC]   = useState(false);
    const [touched, setTouched]   = useState({});
    const [recoverModal, setRecoverModal] = useState(false);
    const [recoverLoading, setRecoverLoading] = useState(false);
    const [recoverMsg, setRecoverMsg] = useState('');

    const change = (e) => {
        const { name, value, type, checked } = e.target;
        const val = type === 'checkbox' ? checked : value;

        setForm(prev => ({ ...prev, [name]: val }));
        setTouched(prev => ({ ...prev, [name]: true }));

        const next = { ...errors };

        if (name === 'email') {
            emailRef.current = val;
            setEmailChecked(false);
            setEmailExists(false);
            if (val && !validateEmail(val)) next.email = '올바른 이메일 형식이 아니에요.';
            else delete next.email;
        }

        if (name === 'password') {
            const err = validatePassword(val);
            if (err) next.password = err; else delete next.password;
            if (touched.passwordConfirm && form.passwordConfirm) {
                if (val !== form.passwordConfirm) next.passwordConfirm = '비밀번호가 일치하지 않아요.';
                else delete next.passwordConfirm;
            }
        }

        if (name === 'passwordConfirm') {
            if (val && val !== form.password) next.passwordConfirm = '비밀번호가 일치하지 않아요.';
            else delete next.passwordConfirm;
        }

        if (name === 'nickname') {
            const err = val ? validateNickname(val) : null;
            if (err) next.nickname = err; else delete next.nickname;
        }

        if (name === 'agreedTerms') {
            if (val) delete next.agreedTerms;
            else next.agreedTerms = '이용약관에 동의해 주세요.';
        }

        setErrors(next);
    };

    const checkEmail = async () => {
        if (!validateEmail(form.email)) {
            setErrors(prev => ({ ...prev, email: '올바른 이메일 형식이 아니에요.' }));
            return;
        }
        const email = form.email;
        try {
            const { data } = await api.post('/auth/check-email', { email });
            if (emailRef.current !== email) return; // 응답 전에 이메일을 고쳤으면 이 결과는 버린다
            setEmailChecked(true);
            setEmailExists(data.exists);
            if (data.exists) setErrors(prev => ({ ...prev, email: '이미 사용 중인 이메일이에요.' }));
            else setErrors(prev => { const e = { ...prev }; delete e.email; return e; });
        } catch (err) {
            if (emailRef.current !== email) return;
            setErrors(prev => ({ ...prev, email: err.response?.data?.message || '중복 확인 중 오류가 발생했어요.' }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setTouched({ email: true, password: true, passwordConfirm: true, nickname: true, agreedTerms: true, address: true });

        const errs = {};
        if (!validateEmail(form.email))  errs.email = '올바른 이메일 형식이 아니에요.';
        else if (!emailChecked)          errs.email = '이메일 중복 확인을 해 주세요.';
        else if (emailExists)            errs.email = '이미 사용 중인 이메일이에요.';

        const pwErr = validatePassword(form.password);
        if (pwErr) errs.password = pwErr;
        if (form.password !== form.passwordConfirm) errs.passwordConfirm = '비밀번호가 일치하지 않아요.';

        const nickErr = validateNickname(form.nickname);
        if (nickErr) errs.nickname = nickErr;

        if (!form.agreedTerms) errs.agreedTerms = '이용약관에 동의해 주세요.';

        setErrors(errs);
        if (Object.keys(errs).length > 0) return;

        setLoading(true);
        try {
            const { data: deletedCheck } = await api.post('/auth/check-deleted', {
                email: form.email
            });

            if (deletedCheck.deleted && deletedCheck.recoverable) {
                setLoading(false);
                setRecoverModal(true);
                return;
            }

            await api.post('/auth/signup', {
                email:         form.email,
                password:      form.password,
                name:          certInfo.name,
                phone:         certInfo.phone,
                nickname:      form.nickname,
                address:       form.address,
                addressDetail: form.addressDetail,
                impUid:        certInfo.impUid,
            });
            onComplete(form.email);
        } catch (err) {
            showToast(err.response?.data?.message || '회원가입 중 오류가 발생했어요.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleRecover = async () => {
        setRecoverLoading(true);
        setRecoverMsg('');
        try {
            // 서버가 본인인증 결과(impUid)로 이름·전화번호를 직접 확인한다.
            const { data } = await api.post('/auth/recover-account', {
                email: form.email,
                impUid: certInfo.impUid,
            });
            setRecoverMsg(data.message);
        } catch (err) {
            setRecoverMsg(err.response?.data?.message || '계정 복구에 실패했어요.');
        } finally {
            setRecoverLoading(false);
        }
    };

    const pwStrength  = getPasswordStrength(form.password);
    const pwMatch     = form.passwordConfirm.length > 0 && form.password === form.passwordConfirm;
    const pwMismatch  = form.passwordConfirm.length > 0 && form.password !== form.passwordConfirm;

    return (
        <>
            {recoverModal && (
                <div className={styles['recover-overlay']} onClick={() => setRecoverModal(false)}>
                    <div className={styles['recover-modal']} onClick={e => e.stopPropagation()}>
                        <h3 className={styles['recover-title']}>탈퇴된 계정 발견</h3>
                        <p className={styles['recover-desc']}>
                            <strong>{form.email}</strong> 계정이 탈퇴 보류 상태예요.<br/>
                            {/^(kakao_\d+@kakao|google_\d+@google)\.com$/.test(form.email)
                                ? '복구하시면 가입하신 카카오·구글 로그인으로 이용할 수 있어요.'
                                : '복구하시면 해당 이메일로 임시 비밀번호가 발송돼요.'}
                        </p>
                        {recoverMsg && (
                            <p className={styles['recover-msg']}>{recoverMsg}</p>
                        )}
                        {!recoverMsg ? (
                            <div className={styles['recover-btn-row']}>
                                <button
                                    type="button"
                                    className={styles['recover-btn-cancel']}
                                    onClick={() => setRecoverModal(false)}>
                                    취소
                                </button>
                                <button
                                    type="button"
                                    className={styles['recover-btn-confirm']}
                                    onClick={handleRecover}
                                    disabled={recoverLoading}>
                                    {recoverLoading ? '처리 중...' : '계정 복구'}
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                className={styles['recover-login-link']}
                                onClick={() => navigate('/login')}>
                                로그인 페이지로 이동
                            </button>
                        )}
                    </div>
                </div>
            )}

            <form className="auth-body" onSubmit={handleSubmit} noValidate>
                <h1 className="auth-headline">정보를<br/>입력해 주세요</h1>
                <p className="auth-sub">계정을 만들고 주식 정보 보기를 시작하세요</p>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-name">이름</label>
                    <input id="signup-name" className={`auth-input ${styles['input-disabled']}`} value={certInfo.name} disabled />
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-phone">휴대폰 번호</label>
                    <input id="signup-phone" className={`auth-input ${styles['input-disabled']}`} value={certInfo.phone} disabled />
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-email">
                        이메일(아이디) <span className={styles.required}>*</span>
                    </label>
                    <div className={styles['input-row']}>
                        <input id="signup-email"
                            className={`auth-input ${errors.email ? 'error' : ''}`} aria-invalid={!!errors.email}
                            name="email" type="email" autoComplete="email"
                            placeholder="example@naver.com"
                            value={form.email}
                            onChange={change}
                        />
                        <button type="button" className={styles['check-btn']} onClick={checkEmail}>
                            중복 확인
                        </button>
                    </div>
                    {emailChecked && !emailExists && !errors.email &&
                        <span className={styles['msg-ok']}>✓ 사용 가능한 이메일이에요.</span>}
                    {errors.email && <p className="auth-error-msg" role="alert">{errors.email}</p>}
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-password">
                        비밀번호 <span className={styles.required}>*</span>
                    </label>
                    <div className="auth-input-row">
                        <input id="signup-password"
                            className={`auth-input ${errors.password ? 'error' : ''}`} aria-invalid={!!errors.password}
                            name="password" type={showPw ? 'text' : 'password'}
                            placeholder="영문 대소문자·숫자·특수문자 포함 8자 이상"
                            value={form.password}
                            onChange={change}
                            autoComplete="new-password"
                        />
                        <button
                            type="button"
                            className="auth-input-eye"
                            onClick={() => setShowPw(p => !p)}
                            aria-label={showPw ? '비밀번호 숨기기' : '비밀번호 보기'} aria-pressed={showPw}>
                            {showPw ? '🙈' : '👁'}
                        </button>
                    </div>

                    {form.password && (
                        <div className={styles['strength-wrap']}>
                            <div className={styles['strength-bars']}>
                                {[1, 2, 3, 4].map(lv => (
                                    <div
                                        key={lv}
                                        className={`${styles['strength-bar']} ${pwStrength >= lv ? styles[`lv${pwStrength}`] : ''}`}
                                    />
                                ))}
                            </div>
                            <span className={`${styles['strength-label']} ${styles[`lv${pwStrength}`] || ''}`}>
                                {STRENGTH_LABELS[pwStrength]}
                            </span>
                        </div>
                    )}

                    <p className={styles.hint}>영문 대소문자·숫자·특수문자 포함 8자 이상</p>
                    {errors.password && <p className="auth-error-msg" role="alert">{errors.password}</p>}
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-password-confirm">
                        비밀번호 확인 <span className={styles.required}>*</span>
                    </label>
                    <div className="auth-input-row">
                        <input id="signup-password-confirm"
                            className={`auth-input ${pwMismatch ? 'error' : ''}`}
                            name="passwordConfirm" type={showPwC ? 'text' : 'password'}
                            placeholder="비밀번호를 다시 입력하세요"
                            value={form.passwordConfirm}
                            onChange={change}
                            autoComplete="new-password"
                        />
                        <button
                            type="button"
                            className="auth-input-eye"
                            onClick={() => setShowPwC(p => !p)}
                            aria-label={showPwC ? '비밀번호 숨기기' : '비밀번호 보기'} aria-pressed={showPwC}>
                            {showPwC ? '🙈' : '👁'}
                        </button>
                    </div>
                    {form.passwordConfirm && (
                        pwMatch
                            ? <span className={styles['msg-ok']}>✓ 비밀번호가 일치해요.</span>
                            : <p className="auth-error-msg" role="alert">비밀번호가 일치하지 않아요.</p>
                    )}
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-nickname">
                        닉네임 <span className={styles.required}>*</span>
                    </label>
                    <input id="signup-nickname"
                        className={`auth-input ${errors.nickname ? 'error' : ''}`} aria-invalid={!!errors.nickname}
                        name="nickname"
                        autoComplete="nickname"
                        placeholder="한글 2~8자 / 영문·숫자 혼합 4~8자"
                        maxLength={8}
                        value={form.nickname}
                        onChange={change}
                    />
                    <p className={styles.hint}>특수문자 불가 / 한글만 2~8자 / 혼합: 4~8자</p>
                    {errors.nickname && <p className="auth-error-msg" role="alert">{errors.nickname}</p>}
                    {touched.nickname && !errors.nickname && form.nickname &&
                        <span className={styles['msg-ok']}>✓ 쓸 수 있는 형식이에요. 중복 여부는 가입할 때 확인해요.</span>}
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-address">
                        주소 <span className={styles.hint}>(선택)</span>
                    </label>
                    <div className={styles['input-row']}>
                        <input id="signup-address"
                            className={`auth-input ${errors.address ? 'error' : ''}`} aria-invalid={!!errors.address}
                            value={form.address}
                            readOnly
                            placeholder="주소 검색을 눌러주세요"
                        />
                        <AddressSearch onSelect={(addr) => {
                            setForm(prev => ({ ...prev, address: addr }));
                            setTouched(prev => ({ ...prev, address: true }));
                            setErrors(prev => { const e = { ...prev }; delete e.address; return e; });
                        }} />
                    </div>
                    {errors.address && <p className="auth-error-msg" role="alert">{errors.address}</p>}
                    {form.address && <span className={styles['msg-ok']}>✓ 주소를 골랐어요.</span>}
                    <input
                        className={`auth-input ${styles['input-detail-spaced']}`}
                        name="addressDetail"
                        placeholder="세부주소 입력 (선택)"
                        value={form.addressDetail}
                        onChange={change}
                    />
                </div>

                <div className={styles['terms-row']}>
                    <label className={styles['terms-label']}>
                        <input
                            type="checkbox"
                            name="agreedTerms"
                            checked={form.agreedTerms}
                            onChange={change}
                        />
                        <span>
                            <a href="/terms" target="_blank" rel="noreferrer" className={styles['terms-link']}>이용약관</a>{' '}및{' '}
                            <a href="/privacy" target="_blank" rel="noreferrer" className={styles['terms-link']}>개인정보처리방침</a>에 동의해요{' '}
                            <span className={styles.required}>(필수)</span>
                        </span>
                    </label>
                    {errors.agreedTerms && <p className="auth-error-msg" role="alert">{errors.agreedTerms}</p>}
                </div>

                <div className="auth-cta-bar">
                    <button className="auth-btn" type="submit" disabled={loading}>
                        {loading ? '처리 중...' : '회원가입 완료'}
                    </button>
                </div>
            </form>
        </>
    );
}
