import { useState, useRef, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { serverMessage } from '../api/axiosInstance';
import { useToast } from '../hooks/useToast';
import { validatePassword, PASSWORD_HINT } from '../utils/password';
import { validateNickname, NICKNAME_HINT } from '../utils/nickname';
import styles from '../styles/components/SignupFormStep.toss.module.css';
import PasswordInput from './PasswordInput';
import PasswordStrength from './PasswordStrength';
import RecoverAccountModal from './RecoverAccountModal';

interface CertInfo { name: string; phone: string; impUid?: string }

function validateEmail(v: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export default function SignupFormStep({ certInfo, onComplete }: { certInfo: CertInfo; onComplete: (email: string) => void }) {
    const navigate = useNavigate();
    const { showToast } = useToast();
    const [emailChecked, setEmailChecked] = useState(false);
    const [emailExists, setEmailExists]   = useState(false);
    const emailRef = useRef(''); // 중복 확인 응답이 올 때 입력칸의 최신 이메일
    const [errors, setErrors]             = useState<Record<string, string>>({});
    const [form, setForm]                 = useState({
        email: '', password: '', passwordConfirm: '',
        nickname: '',
        agreedTerms: false,
    });
    const [loading, setLoading]   = useState(false);
    const [touched, setTouched]   = useState<Record<string, boolean>>({});
    const [recoverModal, setRecoverModal] = useState(false);
    const [recoverLoading, setRecoverLoading] = useState(false);
    const [recoverMsg, setRecoverMsg] = useState('');

    const change = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        const val = type === 'checkbox' ? checked : value;

        setForm(prev => ({ ...prev, [name]: val }));
        setTouched(prev => ({ ...prev, [name]: true }));

        const next = { ...errors };

        if (name === 'email') {
            emailRef.current = value;
            setEmailChecked(false);
            setEmailExists(false);
            if (value && !validateEmail(value)) next.email = '올바른 이메일 형식이 아닙니다.';
            else delete next.email;
        }

        if (name === 'password') {
            const err = validatePassword(value);
            if (err) next.password = err; else delete next.password;
            if (touched.passwordConfirm && form.passwordConfirm) {
                if (val !== form.passwordConfirm) next.passwordConfirm = '비밀번호가 일치하지 않습니다.';
                else delete next.passwordConfirm;
            }
        }

        if (name === 'passwordConfirm') {
            if (val && val !== form.password) next.passwordConfirm = '비밀번호가 일치하지 않습니다.';
            else delete next.passwordConfirm;
        }

        if (name === 'nickname') {
            const err = value ? validateNickname(value) : null;
            if (err) next.nickname = err; else delete next.nickname;
        }

        if (name === 'agreedTerms') {
            if (val) delete next.agreedTerms;
            else next.agreedTerms = '이용약관에 동의해 주십시오.';
        }

        setErrors(next);
    };

    const checkEmail = async () => {
        if (!validateEmail(form.email)) {
            setErrors(prev => ({ ...prev, email: '올바른 이메일 형식이 아닙니다.' }));
            return;
        }
        const email = form.email;
        try {
            const { data } = await api.post('/auth/check-email', { email });
            if (emailRef.current !== email) return; // 응답 전에 이메일을 고쳤으면 이 결과는 버린다
            setEmailChecked(true);
            setEmailExists(data.exists);
            if (data.exists) setErrors(prev => ({ ...prev, email: '이미 사용 중인 이메일입니다.' }));
            else setErrors(prev => { const e = { ...prev }; delete e.email; return e; });
        } catch (err) {
            if (emailRef.current !== email) return;
            setErrors(prev => ({ ...prev, email: serverMessage(err) || '중복 확인 중 오류가 발생했습니다.' }));
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setTouched({ email: true, password: true, passwordConfirm: true, nickname: true, agreedTerms: true });

        const errs: Record<string, string> = {};
        if (!validateEmail(form.email))  errs.email = '올바른 이메일 형식이 아닙니다.';
        else if (!emailChecked)          errs.email = '이메일 중복 확인을 해 주십시오.';
        else if (emailExists)            errs.email = '이미 사용 중인 이메일입니다.';

        const pwErr = validatePassword(form.password);
        if (pwErr) errs.password = pwErr;
        if (form.password !== form.passwordConfirm) errs.passwordConfirm = '비밀번호가 일치하지 않습니다.';

        const nickErr = validateNickname(form.nickname);
        if (nickErr) errs.nickname = nickErr;

        if (!form.agreedTerms) errs.agreedTerms = '이용약관에 동의해 주십시오.';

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
                impUid:        certInfo.impUid,
            });
            onComplete(form.email);
        } catch (err) {
            showToast(serverMessage(err) || '회원가입 중 오류가 발생했습니다.', 'error');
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
            setRecoverMsg(serverMessage(err) || '계정 복구에 실패했습니다.');
        } finally {
            setRecoverLoading(false);
        }
    };

    const pwMatch     = form.passwordConfirm.length > 0 && form.password === form.passwordConfirm;
    const pwMismatch  = form.passwordConfirm.length > 0 && form.password !== form.passwordConfirm;

    return (
        <>
            {recoverModal && (
                <RecoverAccountModal
                    email={form.email}
                    msg={recoverMsg}
                    loading={recoverLoading}
                    onRecover={handleRecover}
                    onClose={() => setRecoverModal(false)}
                    onLogin={() => navigate('/login')}
                />
            )}

            <form className="auth-body" onSubmit={handleSubmit} noValidate>
                <h1 className="auth-headline">정보를<br/>입력해 주십시오</h1>
                <p className="auth-sub">계정을 만들고 주식 정보 보기를 시작하십시오</p>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-name">이름</label>
                    <input id="signup-name" className={`auth-input ${styles['input-disabled']}`} value={certInfo.name} disabled />
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-phone">휴대폰 번호</label>
                    <input id="signup-phone" className={`auth-input ${styles['input-disabled']}`} value={certInfo.phone.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3')} disabled />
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
                        <span className={styles['msg-ok']}>✓ 사용 가능한 이메일입니다.</span>}
                    {errors.email && <p className="auth-error-msg" role="alert">{errors.email}</p>}
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-password">
                        비밀번호 <span className={styles.required}>*</span>
                    </label>
                    <PasswordInput
                        id="signup-password"
                        name="password"
                        placeholder="비밀번호를 입력하십시오"
                        value={form.password}
                        onChange={change}
                        autoComplete="new-password"
                        invalid={!!errors.password}
                    />


                    <PasswordStrength password={form.password} />

                    <p className={styles.hint}>{PASSWORD_HINT}</p>
                    {errors.password && <p className="auth-error-msg" role="alert">{errors.password}</p>}
                </div>

                <div className="auth-field">
                    <label className="auth-label" htmlFor="signup-password-confirm">
                        비밀번호 확인 <span className={styles.required}>*</span>
                    </label>
                    <PasswordInput
                        id="signup-password-confirm"
                        name="passwordConfirm"
                        placeholder="비밀번호를 다시 입력하십시오"
                        value={form.passwordConfirm}
                        onChange={change}
                        autoComplete="new-password"
                        invalid={pwMismatch}
                    />
                    {form.passwordConfirm && (
                        pwMatch
                            ? <span className={styles['msg-ok']}>✓ 비밀번호가 일치합니다.</span>
                            : <p className="auth-error-msg" role="alert">비밀번호가 일치하지 않습니다.</p>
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
                        placeholder="닉네임을 입력하십시오"
                        maxLength={8}
                        value={form.nickname}
                        onChange={change}
                    />
                    <p className={styles.hint}>{NICKNAME_HINT}</p>
                    {errors.nickname && <p className="auth-error-msg" role="alert">{errors.nickname}</p>}
                    {touched.nickname && !errors.nickname && form.nickname &&
                        <span className={styles['msg-ok']}>✓ 쓸 수 있는 형식입니다. 중복 여부는 가입할 때 확인합니다.</span>}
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
                            <a href="/privacy" target="_blank" rel="noreferrer" className={styles['terms-link']}>개인정보처리방침</a>에 동의합니다{' '}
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
