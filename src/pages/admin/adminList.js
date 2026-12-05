// 관리자 표 공통: 페이지 나누기와 날짜 표시.
export const PER_PAGE = 50;

export function paginate(list, page) {
  // 목록이 줄어 현재 페이지가 끝을 넘으면 마지막 페이지를 보인다(Pager 도 같은 기준).
  const p = Math.min(page, pageCount(list));
  return list.slice((p - 1) * PER_PAGE, p * PER_PAGE);
}

export function pageCount(list) {
  return Math.max(1, Math.ceil(list.length / PER_PAGE));
}

export function formatDate(v, withTime = false) {
  if (!v) return '-';
  const d = new Date(v);
  return withTime ? d.toLocaleString('ko-KR') : d.toLocaleDateString('ko-KR');
}
