import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { serverMessage } from '../api/axiosInstance';
import { useToast } from '../hooks/useToast';
import { loadPortOne, requestCertification } from '../utils/portone';
import shared from '../styles/pages/AuthShared.module.css';
import styles from '../styles/components/PhoneVerifyStep.toss.module.css';

export default function PhoneVerifyStep({ onCertified, onExistingFound }) {
    const navigate = useNavigate();
    const { showToast } = useToast();

    useEffect(loadPortOne, []);

    const handleVerify = async () => {
        let impUid;
        try {
            impUid = await requestCertification();
        } catch (err) {
            showToast(err.message, 'error');
            return;
        }

        try {
            const { data } = await api.post('/auth/certify', { impUid });
            if (data.existingMember === true && typeof onExistingFound === 'function') {
                onExistingFound({
                    name: data.name,
                    phone: data.phone,
                    impUid,
                    provider: data.existingProvider ?? null,
                    maskedEmail: data.existingMaskedEmail ?? null,
                });
                return;
            }
            onCertified({ name: data.name, phone: data.phone, impUid });
        } catch (err) {
            showToast(serverMessage(err) || '본인인증 정보 확인에 실패했습니다.', 'error');
        }
    };

    return (
        <>
            <div className="auth-hero">
                <div className="auth-hero-emoji">📱</div>
                <h1 className="auth-hero-title">본인인증을<br/>진행해 주십시오</h1>
                <p className="auth-hero-sub">회원가입 시작 전 본인 명의 휴대폰으로<br/>인증해 주십시오</p>
            </div>

            <div className="auth-body">
                <ul className={styles['info-list']}>
                    <li>휴대폰 본인인증을 통해 본인을 확인합니다.</li>
                    <li>인증 후 휴대폰 번호가 자동으로 입력됩니다.</li>
                    <li>본인 명의의 휴대폰이 필요합니다.</li>
                </ul>
            </div>

            <div className="auth-cta-bar">
                <button type="button" className="auth-btn" onClick={handleVerify}>
                    휴대폰 본인인증 시작
                </button>
                <button
                    type="button"
                    className={`auth-btn auth-btn-secondary ${shared['btn-secondary-spaced']}`}
                    onClick={() => navigate('/login')}>
                    이미 계정이 있습니다
                </button>
            </div>
        </>
    );
}
