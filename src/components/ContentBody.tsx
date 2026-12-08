import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import useDialog from '../hooks/useDialog';
import { splitBody } from '../utils/contentImages';
import { isRichNotice, renderNotice } from '../utils/noticeFormat';
import styles from '../styles/components/ContentImages.module.css';
import type { UploadedImage } from '../types';

interface Props {
  text: string | null;
  images: UploadedImage[] | undefined;
  onExpired?: () => void; // 서명 주소가 만료돼 그림을 못 받으면 목록을 다시 불러온다
  className?: string;
  rich?: boolean; // 공지: 편집기로 쓴 HTML 본문이면 허용한 서식만 그린다. 일반 텍스트 공지·문의는 글자 그대로
}

/**
 * 글 본문 + 첨부 이미지. 본문은 텍스트로만 그리고(HTML 로 해석하지 않는다), [이미지N] 자리에 N번 이미지를
 * 본문 너비로 넣는다. 본문에 안 쓴 이미지는 아래에 붙인다. 이미지를 누르면 같은 화면에서 크게 본다.
 */
export default function ContentBody({ text, images = [], onExpired, className = '', rich = false }: Props) {
  // 다시 불러와도 안 되는 그림 때문에 끝없이 요청하지 않게 한 번만
  const retried = useRef(false);
  const [zoom, setZoom] = useState<number | null>(null);
  const { parts, unused } = splitBody(text ?? '', images.length);

  const handleError = () => {
    if (retried.current || !onExpired) return;
    retried.current = true;
    onExpired();
  };

  const image = (i: number, key: string) => (
    <button key={key} type="button" className={styles.fullButton} onClick={() => setZoom(i)} aria-label={`첨부 이미지 ${i + 1} 크게 보기`}>
      <img className={styles.fullImage} src={images[i].url || undefined} alt={`첨부 이미지 ${i + 1}`} loading="lazy" onError={handleError} />
    </button>
  );

  return (
    <div className={`${styles.content} ${className}`}>
      {rich && isRichNotice(text ?? '')
        ? renderNotice(text ?? '', t => splitBody(t, images.length).parts.map((p, k) => (typeof p === 'number' ? image(p, `i${k}`) : p)))
        : parts.map((p, k) => (typeof p === 'number' ? image(p, `i${k}`) : <span key={`t${k}`}>{p}</span>))}
      {unused.map(i => image(i, `u${i}`))}
      {zoom !== null && images[zoom] && <ImageViewer src={images[zoom].url} label={`첨부 이미지 ${zoom + 1}`} onClose={() => setZoom(null)} />}
    </div>
  );
}

// 크게 보기: 화면에 맞춰(원본보다 키우지 않음) 보여 준다. Esc·닫기·아무 곳이나 누르면 닫힌다.
function ImageViewer({ src, label, onClose }: { src: string; label: string; onClose: () => void }) {
  const ref = useDialog(true, onClose);
  return createPortal(
    <div className={styles.viewerOverlay} onClick={onClose}>
      <div ref={ref} className={styles.viewer} role="dialog" aria-modal="true" aria-label={label}>
        <img className={styles.viewerImage} src={src} alt={label} />
        <button type="button" className={styles.viewerClose} onClick={onClose} aria-label="닫기">✕</button>
      </div>
    </div>,
    document.body,
  );
}
