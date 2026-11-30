// 상승·하락 색(tokens.css의 --c-up/--c-down). 상승색 설정(data-up)과 다크 모드를 따른다.
// 차트 라이브러리는 CSS 변수를 직접 못 읽어 그릴 때 값을 꺼내 쓴다. 투명도는 '#RRGGBB' + 'AA' 꼴로 붙인다.
export function upDownColors() {
  const css = getComputedStyle(document.documentElement);
  return {
    up: css.getPropertyValue('--c-up').trim() || '#F9262A',
    down: css.getPropertyValue('--c-down').trim() || '#0073CF',
  };
}
