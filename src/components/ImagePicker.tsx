import { useEffect, useId, useState, type ChangeEvent } from 'react';
import { checkImages, IMAGE_TYPES, MAX_IMAGES } from '../utils/contentImages';
import styles from '../styles/components/ContentImages.module.css';
import type { UploadedImage } from '../types';

interface Props {
  files: File[];
  onFilesChange: (files: File[]) => void;
  kept?: UploadedImage[]; // 수정할 때 남겨 둘 기존 이미지
  onRemoveKept?: (imageId: number) => void;
  disabled?: boolean;
}

/** 이미지 첨부: 파일 고르기(키보드로도 열림), 미리보기, 한 장씩 빼기. 규칙에 어긋나면 고르지 않고 이유를 보인다. */
export default function ImagePicker({ files, onFilesChange, kept = [], onRemoveKept, disabled = false }: Props) {
  const id = useId();
  const [error, setError] = useState('');
  // 미리보기 주소는 effect 안에서 만들고 지운다(StrictMode 가 effect 를 두 번 돌려도 지운 주소를 쓰지 않게)
  const [preview, setPreview] = useState<{ files: File[]; urls: string[] }>({ files: [], urls: [] });
  useEffect(() => {
    const urls = files.map(f => URL.createObjectURL(f));
    const frame = requestAnimationFrame(() => setPreview({ files, urls }));
    return () => { cancelAnimationFrame(frame); urls.forEach(u => URL.revokeObjectURL(u)); };
  }, [files]);
  const previews = preview.files === files ? preview.urls : []; // 지난 목록의(이미 지운) 주소는 쓰지 않는다

  const total = kept.length + files.length;

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = ''; // 같은 파일을 다시 고를 수 있게
    if (!picked.length) return;
    const reason = checkImages([...files, ...picked], kept.length);
    setError(reason ?? '');
    if (!reason) onFilesChange([...files, ...picked]);
  };

  const removeFile = (index: number) => {
    setError('');
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className={styles.picker}>
      <input
        id={id}
        className={styles.fileInput}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        multiple
        disabled={disabled || total >= MAX_IMAGES}
        onChange={pick}
      />
      <label htmlFor={id} className={styles.pickButton}>이미지 첨부 ({total}/{MAX_IMAGES})</label>
      <p className={styles.hint}>PNG·JPG·GIF·WEBP, 한 장에 5MB, {MAX_IMAGES}장까지</p>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {total > 0 && (
        <ul className={styles.gallery} aria-label="첨부할 이미지">
          {kept.map((img, i) => (
            <li key={`kept-${img.imageId}`} className={styles.item}>
              <img className={styles.thumb} src={img.url} alt={`기존 이미지 ${i + 1}`} />
              <button type="button" className={styles.remove} onClick={() => onRemoveKept?.(img.imageId)} aria-label={`기존 이미지 ${i + 1} 빼기`} disabled={disabled}>✕</button>
            </li>
          ))}
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className={styles.item}>
              <img className={styles.thumb} src={previews[i] || undefined} alt={`새 이미지 ${i + 1}: ${f.name}`} />
              <button type="button" className={styles.remove} onClick={() => removeFile(i)} aria-label={`새 이미지 ${i + 1} 빼기`} disabled={disabled}>✕</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
