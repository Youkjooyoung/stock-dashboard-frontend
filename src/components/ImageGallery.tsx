import { useRef } from 'react';
import styles from '../styles/components/ContentImages.module.css';
import type { UploadedImage } from '../types';

interface Props {
  images: UploadedImage[] | undefined;
  label: string; // alt·목록 이름에 쓰는 말 (예: '문의 이미지')
  onExpired?: () => void; // 서명 주소가 만료돼 그림을 못 받으면 목록을 다시 불러온다
}

/** 첨부 이미지 썸네일. 누르면 새 탭에서 원본 크기로 본다. */
export default function ImageGallery({ images, label, onExpired }: Props) {
  // 다시 불러와도 안 되는 그림 때문에 끝없이 요청하지 않게 한 번만
  const retried = useRef(false);
  if (!images?.length) return null;

  const handleError = () => {
    if (retried.current || !onExpired) return;
    retried.current = true;
    onExpired();
  };

  return (
    <ul className={styles.gallery} aria-label={label}>
      {images.map((img, i) => (
        <li key={img.imageId}>
          <a className={styles.thumbLink} href={img.url} target="_blank" rel="noopener noreferrer" aria-label={`${label} ${i + 1} 크게 보기 (새 탭)`}>
            <img className={styles.thumb} src={img.url} alt={`${label} ${i + 1}`} loading="lazy" onError={handleError} />
          </a>
        </li>
      ))}
    </ul>
  );
}
