import { useEffect, useState } from 'react';

/** 창이 px 보다 아래로 스크롤됐는지. 값이 바뀔 때만 다시 그린다. */
export default function useScrolledPast(px: number): boolean {
  const [past, setPast] = useState(() => window.scrollY > px);
  useEffect(() => {
    const update = () => setPast(window.scrollY > px);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [px]);
  return past;
}
