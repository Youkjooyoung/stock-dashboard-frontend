import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { isRichNotice, renderNotice, toEditorHtml } from './noticeFormat';

const draw = (html) => render(renderNotice(html)).container.firstChild;

describe('renderNotice', () => {
  it('허용한 서식(문단·굵게·밑줄·제목·목록·글자색)을 그린다', () => {
    const box = draw('<h3>안내</h3><p><strong>점검</strong> <u>밑줄</u> <span data-tone="red">주의</span><span data-tone="mint">새 기능</span></p><p></p><ul><li><p>하나</p></li></ul><ol><li><p>둘</p></li></ol>');
    expect(box.querySelector('h3').textContent).toBe('안내');
    expect(box.querySelector('strong').textContent).toBe('점검');
    expect(box.querySelector('u').textContent).toBe('밑줄');
    const [red, mint] = box.querySelectorAll('p span');
    expect(red.className).toMatch(/red/);
    expect(mint.className).toMatch(/mint/);
    expect(box.querySelectorAll('p')[1].querySelector('br')).not.toBeNull(); // 빈 문단은 빈 줄
    expect(box.querySelector('ul li').textContent).toBe('하나');
    expect(box.querySelector('ol li').textContent).toBe('둘');
  });

  it('스크립트·이미지·링크·속성은 옮기지 않고 글자만 남긴다', () => {
    const box = draw('<p style="color:red" onclick="x()"><a href="javascript:alert(1)">링크</a><img src=x onerror="alert(1)"><script>alert(2)</script><span data-tone="yellow" style="color:#ff0">노랑</span></p>');
    expect(box.querySelector('a, img, script, [style], [onclick], [href]')).toBeNull();
    expect(box.querySelector('p span[class]')).toBeNull(); // 모르는 색은 칠하지 않는다
    expect(box.textContent).toBe('링크alert(2)노랑');
  });

  it('글자 속 엔티티는 글자로 풀고, 닫히지 않거나 엇갈린 태그도 글자를 잃지 않는다', () => {
    expect(draw('<p>a &amp; b &lt;i&gt; &#39;q&#x27;&nbsp;&bogus;</p>').textContent).toBe("a & b <i> 'q' &bogus;");
    expect(draw('<p>a &lt;i&gt;</p>').querySelector('i')).toBeNull();
    const box = draw('<p><strong>굵게<u>밑줄</p><p>다음</strong></p>');
    expect(box.querySelectorAll('p')).toHaveLength(2);
    expect(box.textContent).toBe('굵게밑줄다음');
  });

  it('글 조각을 renderText 에 넘긴다(이미지 자리 표시 처리)', () => {
    const { container } = render(renderNotice('<p>앞[이미지1]뒤</p>', t => t.replace('[이미지1]', '#')));
    expect(container.textContent).toBe('앞#뒤');
  });
});

describe('isRichNotice · toEditorHtml', () => {
  it('편집기 HTML 만 서식 본문으로 보고, 일반 텍스트(기존 공지·자동 안내)는 아니다', () => {
    expect(isRichNotice('<p>안녕</p>')).toBe(true);
    expect(isRichNotice('<ul><li>x</li></ul>')).toBe(true);
    expect(isRichNotice('점검 안내 <p>')).toBe(false);
    expect(isRichNotice('<b>굵게</b>')).toBe(false);
  });

  it('일반 텍스트는 줄마다 문단으로 감싸고 글자를 이스케이프한다', () => {
    expect(toEditorHtml('첫 줄\n\n<b>&')).toBe('<p>첫 줄</p><p></p><p>&lt;b&gt;&amp;</p>');
    expect(toEditorHtml('<p>그대로</p>')).toBe('<p>그대로</p>');
    expect(toEditorHtml('')).toBe('');
  });
});
