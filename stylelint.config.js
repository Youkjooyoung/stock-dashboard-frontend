// 디자인 토큰(src/styles/tokens.css) 강제: 색과 전역 레이어는 토큰으로만 쓴다.
/** @type {import('stylelint').Config} */
export default {
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla'],
    // 0~99 는 컴포넌트 안쪽 순서용. 화면 전체 레이어는 --z-* 토큰.
    'declaration-property-value-allowed-list': { 'z-index': ['/^var[(]--z-/', '/^-?[0-9]{1,2}$/', 'auto'] },
  },
  overrides: [{ files: ['src/styles/tokens.css'], rules: { 'color-no-hex': null, 'color-named': null, 'function-disallowed-list': null } }],
};
