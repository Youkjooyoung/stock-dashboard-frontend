// 관리자 표 공통: 페이지 나누기와 날짜 표시.
export const PER_PAGE = 50;

export function paginate(list, page) {
  return list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
}

export function pageCount(list) {
  return Math.max(1, Math.ceil(list.length / PER_PAGE));
}

export function formatDate(v, withTime = false) {
  if (!v) return '-';
  const d = new Date(v);
  return withTime ? d.toLocaleString('ko-KR') : d.toLocaleDateString('ko-KR');
}
