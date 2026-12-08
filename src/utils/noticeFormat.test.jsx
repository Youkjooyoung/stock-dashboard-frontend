import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { formatNotice, wrapSelection } from './noticeFormat';

const html = (text) => render(<p>{formatNotice(text)}</p>).container.firstChild;

describe('formatNotice', () => {
  it('굵게와 두 강조색, 색 안의 굵게를 그린다', () => {
    const p = html('**점검** 안내 {빨강:주의} {민트:**새 기능**}');
    expect(p.querySelector('strong').textContent).toBe('점검');
    const [red, mint] = p.querySelectorAll('span');
    expect(red.textContent).toBe('주의');
    expect(red.className).toMatch(/red/);
    expect(mint.className).toMatch(/mint/);
    expect(mint.querySelector('strong').textContent).toBe('새 기능');
    expect(p.textContent).toBe('점검 안내 주의 새 기능');
  });

  it('닫히지 않은 표시, 모르는 색, 줄을 넘는 표시, 태그는 글자 그대로 둔다', () => {
    for (const text of ['**열림만', '{빨강:닫힘없음', '{노랑:모르는 색}', '{빨강:}', '**줄\n넘김**', '<script>alert(1)</script>']) {
      const p = html(text);
      expect(p.textContent).toBe(text);
      expect(p.querySelector('strong, span, script')).toBeNull();
    }
  });
});

describe('wrapSelection', () => {
  it('선택한 글자를 감싸고 커서를 닫는 표시 뒤로 옮긴다', () => {
    expect(wrapSelection('점검 안내', 0, 2, '**', '**')).toEqual({ value: '**점검** 안내', cursor: 6 });
  });

  it('선택이 없으면 빈 표시를 넣고 커서를 가운데에 둔다', () => {
    expect(wrapSelection('안내', 2, 2, '{빨강:', '}')).toEqual({ value: '안내{빨강:}', cursor: 6 });
  });

  it('여러 줄을 고르면 빈 줄을 빼고 줄마다 감싼다', () => {
    expect(wrapSelection('가\n\n나', 0, 4, '**', '**').value).toBe('**가**\n\n**나**');
  });
});
