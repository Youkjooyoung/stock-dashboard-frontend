import { useEffect } from 'react';
import { useToast } from '../hooks/useToast';
import styles from '../styles/components/AddressSearch.module.css';

export default function AddressSearch({ onSelect }) {
    const { showToast } = useToast();

    useEffect(() => {
        const script = document.createElement('script');
        script.src = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
        script.async = true;
        document.head.appendChild(script);
        return () => document.head.removeChild(script);
    }, []);

    const handleSearch = () => {
        if (!window.daum?.Postcode) { showToast('주소 검색을 불러오는 중이에요. 잠시 후 다시 눌러주세요.', 'warning'); return; }
        new window.daum.Postcode({
            oncomplete: (data) => {
                const address = data.roadAddress || data.jibunAddress;
                onSelect(address);
            }
        }).open();
    };

    return (
        <button type="button" className={styles.button} onClick={handleSearch}>
            주소 검색
        </button>
    );
}