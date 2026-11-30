import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderMarkdown } from './markdownLite';

const html = text => renderToStaticMarkup(<div>{renderMarkdown(text, 'p')}</div>);

describe('renderMarkdown', () => {
  it('굵게·기울임·제목·목록을 바꾸고 문단을 나눈다', () => {
    expect(html('**흐름:** 반등 *(참고)*')).toBe('<div><p class="p"><span><strong>흐름:</strong> 반등 <em>(참고)</em></span></p></div>');
    expect(html('## 요약\n- 하나\n* 둘')).toBe('<div><p class="p"><span><strong>요약</strong><br/></span><span>• 하나<br/></span><span>• 둘</span></p></div>');
    expect(html('첫 문단\n\n둘째 문단').match(/<p /g)).toHaveLength(2);
  });

  it('답변 속 HTML은 태그로 실행되지 않고 글자로 남는다', () => {
    expect(html('<img src=x onerror=alert(1)>')).toContain('&lt;img');
  });
});
