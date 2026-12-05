import { useEffect, useRef } from 'react';

// 모달 공통 키보드·포커스 처리(WCAG 2.1.2, 2.4.3):
// 열리면 안으로 포커스, Esc 로 닫기, Tab 은 모달 안에서만 돌기, 닫히면 원래 자리로 포커스, 뒤 페이지 스크롤 잠금.
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const openDialogs = []; // 겹쳐 열린 모달 중 맨 위 것만 Esc·Tab 을 받는다
let savedOverflow = '';

export default function useDialog(open, onClose, initialFocusRef) {
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    if (!open) return;
    const token = {};
    if (openDialogs.length === 0) {
      savedOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    }
    openDialogs.push(token);
    const prevFocus = document.activeElement;
    // autoFocus 로 이미 안에 포커스가 있으면 그대로 두고, 아니면 지정한 곳(없으면 첫 칸)으로 옮긴다.
    if (!ref.current?.contains(document.activeElement)) {
      (initialFocusRef?.current || ref.current?.querySelector(FOCUSABLE))?.focus();
    }

    const onKey = (e) => {
      if (openDialogs[openDialogs.length - 1] !== token || !ref.current) return;
      if (e.key === 'Escape') { e.preventDefault(); onCloseRef.current?.(); return; }
      if (e.key !== 'Tab') return;
      const items = ref.current.querySelectorAll(FOCUSABLE);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      const inside = ref.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      openDialogs.splice(openDialogs.indexOf(token), 1);
      if (openDialogs.length === 0) document.documentElement.style.overflow = savedOverflow;
      prevFocus?.focus?.();
    };
    // initialFocusRef 는 ref 객체라 바뀌지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return ref;
}
