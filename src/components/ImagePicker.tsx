import { useEffect, useId, useRef, useState, type ChangeEvent, type RefObject } from 'react';
import ContentBody from './ContentBody';
import { checkImages, IMAGE_TYPES, imageMarker, MAX_IMAGES, removeImageMarker } from '../utils/contentImages';
import styles from '../styles/components/ContentImages.module.css';
import type { UploadedImage } from '../types';

interface Props {
  files: File[];
  onFilesChange: (files: File[]) => void;
  kept?: UploadedImage[]; // 수정할 때 남겨 둘 기존 이미지
  onRemoveKept?: (imageId: number) => void;
  disabled?: boolean;
  // 이미지 자리 표시([이미지N])를 넣고 지울 본문. inputRef 는 파일을 끌어 놓을 칸(textarea 또는 편집기를 감싼 요소).
  // insert 가 있으면(공지 편집기) 커서 자리에 넣는 일을 맡긴다. 없으면 textarea 커서 자리에 넣는다.
  body: { value: string; onChange: (value: string) => void; inputRef: RefObject<HTMLElement | null>; insert?: (markers: string) => void };
  preview?: boolean; // 공지는 편집기에서 결과가 보여 미리보기를 끈다
}

/**
 * 이미지 첨부: 파일 고르기(키보드로도 열림, 내용 칸에 파일을 끌어 놓아도 됨), 한 장씩 빼기,
 * 썸네일을 누르거나 끌어 본문에 자리 표시 넣기, 본문 미리보기.
 * 번호는 남긴 기존 이미지 다음 새 파일 순서로, 서버가 저장하는 순서와 같다.
 */
export default function ImagePicker({ files, onFilesChange, kept = [], onRemoveKept, disabled = false, body, preview: showPreview = true }: Props) {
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

  // 본문 커서 자리에 표시를 넣고 커서를 그 뒤로 옮긴다
  const insert = (markers: string) => {
    if (body.insert) { body.insert(markers); return; }
    const textarea = body.inputRef.current as HTMLTextAreaElement | null;
    const at = textarea?.selectionEnd ?? body.value.length;
    body.onChange(body.value.slice(0, at) + markers + body.value.slice(at));
    const end = at + markers.length;
    requestAnimationFrame(() => textarea?.setSelectionRange(end, end));
  };

  // 규칙에 맞으면 첨부하고 커서 자리에 표시를 넣는다. 아니면 첨부하지 않고 이유를 보인다.
  const addFiles = (picked: File[]) => {
    if (disabled || !picked.length) return;
    const reason = checkImages([...files, ...picked], kept.length);
    setError(reason ?? '');
    if (reason) return;
    insert(picked.map((_, i) => imageMarker(total + i + 1)).join(''));
    onFilesChange([...files, ...picked]);
  };

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = ''; // 같은 파일을 다시 고를 수 있게
    addFiles(picked);
  };

  // PC 의 이미지 파일을 내용 칸에 끌어 놓으면 첨부한다. 글자(썸네일 끌기)는 브라우저 기본 동작으로 놓은 자리에 들어간다.
  const addFilesRef = useRef(addFiles);
  useEffect(() => { addFilesRef.current = addFiles; });
  useEffect(() => {
    const textarea = body.inputRef.current;
    if (!textarea) return;
    const onDrop = (e: DragEvent) => {
      const dropped = Array.from(e.dataTransfer?.files ?? []);
      if (!dropped.length) return;
      e.preventDefault(); // 파일을 브라우저가 열지 않게
      addFilesRef.current(dropped);
    };
    textarea.addEventListener('drop', onDrop);
    return () => textarea.removeEventListener('drop', onDrop);
  }, [body.inputRef]);

  // n번(1부터) 이미지를 빼면 본문에서 그 표시를 지우고 뒤 번호를 당긴다
  const remove = (n: number) => {
    setError('');
    body.onChange(removeImageMarker(body.value, n));
    if (n <= kept.length) onRemoveKept?.(kept[n - 1].imageId);
    else onFilesChange(files.filter((_, i) => i !== n - kept.length - 1));
  };

  const thumbs = [
    ...kept.map(img => ({ key: `kept-${img.imageId}`, src: img.url })),
    ...files.map((f, i) => ({ key: `${f.name}-${i}`, src: previews[i] || undefined })),
  ];
  // 미리보기용 이미지 목록(번호 순서 = 남긴 기존 이미지 → 새 파일)
  const previewImages = thumbs.map((t, i) => ({ imageId: i, url: t.src ?? '' }));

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
      <p className={styles.hint}>PNG·JPG·GIF·WEBP, 한 장에 5MB, {MAX_IMAGES}장까지. 썸네일을 누르거나 내용 칸으로 끌어 놓으면 본문에 [이미지N]으로 들어갑니다.</p>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {total > 0 && (
        <ul className={styles.gallery} aria-label="첨부할 이미지">
          {thumbs.map((t, i) => (
            <li key={t.key} className={styles.item}>
              {/* 누르면 커서 자리에, 내용 칸으로 끌어 놓으면 놓은 자리에 표시가 들어간다(미리보기 주소 blob: 대신) */}
              <button type="button" className={styles.thumbButton} draggable={!disabled} disabled={disabled}
                onClick={() => insert(imageMarker(i + 1))} aria-label={`이미지 ${i + 1} 본문에 넣기`}
                onDragStart={e => { e.dataTransfer.clearData(); e.dataTransfer.setData('text/plain', imageMarker(i + 1)); }}>
                <img className={styles.thumb} src={t.src} alt={`첨부 이미지 ${i + 1}`} />
              </button>
              <span className={styles.number} aria-hidden="true">{i + 1}</span>
              <button type="button" className={styles.remove} onClick={() => remove(i + 1)} aria-label={`첨부 이미지 ${i + 1} 빼기`} disabled={disabled}>✕</button>
            </li>
          ))}
        </ul>
      )}
      {showPreview && total > 0 && (
        <div className={styles.preview} role="group" aria-label="본문 미리보기">
          <p className={styles.previewTitle}>미리보기</p>
          <ContentBody text={body.value} images={previewImages} />
        </div>
      )}
    </div>
  );
}
