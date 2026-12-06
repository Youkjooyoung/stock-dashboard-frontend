import { validatePassword } from '../utils/password';
import styles from '../styles/components/SignupFormStep.toss.module.css';

const STRENGTH_LABELS = ['', '약함', '보통', '강함', '매우 강함'];

// 실제 가입 규칙(utils/password)을 다 채워야 '강함' 이상이 나온다(강함인데 거절되는 일이 없게).
function getPasswordStrength(pw: string) {
    if (!pw) return 0;
    if (validatePassword(pw)) {
        const met = [/[a-z]/, /[A-Z]/, /[0-9]/, /[!@#$%^&*]/].filter(r => r.test(pw)).length;
        return met >= 3 ? 2 : 1;
    }
    return pw.length >= 12 ? 4 : 3;
}

// 가입 화면 비밀번호 강도 막대. 비어 있으면 안 보인다.
export default function PasswordStrength({ password }: { password: string }) {
    if (!password) return null;
    const level = getPasswordStrength(password);
    return (
        <div className={styles['strength-wrap']}>
            <div className={styles['strength-bars']}>
                {[1, 2, 3, 4].map(lv => (
                    <div
                        key={lv}
                        className={`${styles['strength-bar']} ${level >= lv ? styles[`lv${level}`] : ''}`}
                    />
                ))}
            </div>
            <span className={`${styles['strength-label']} ${styles[`lv${level}`] || ''}`}>
                {STRENGTH_LABELS[level]}
            </span>
        </div>
    );
}
