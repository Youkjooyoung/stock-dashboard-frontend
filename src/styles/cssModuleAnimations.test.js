import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

// CSS Modules 는 animation 이름을 파일마다 바꾼다(slideDown → _slideDown_ab12_1).
// global.css 의 keyframes 를 쓰려면 global(slideDown) 으로 적어야 한다. 아니면 애니메이션이 조용히 사라진다.
const files = readdirSync('src', { recursive: true })
  .filter(f => f.endsWith('.module.css'))
  .map(f => [f, readFileSync(`src/${f}`, 'utf8')]);
const globalCss = readFileSync('src/styles/global.css', 'utf8');
const globalKeyframes = new Set([...globalCss.matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1]));

describe('CSS Module 애니메이션', () => {
  it('global.css 의 keyframes 는 global(이름) 으로 쓴다', () => {
    const broken = files.flatMap(([path, css]) => {
      const local = new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1]));
      return [...css.matchAll(/animation(?:-name)?\s*:([^;}]+)/g)]
        .flatMap(m => m[1].replace(/global\([^)]*\)/g, '').match(/[A-Za-z_][\w-]*/g) ?? [])
        .filter(name => globalKeyframes.has(name) && !local.has(name))
        .map(name => `${path}: ${name}`);
    });
    expect(broken).toEqual([]);
  });
});
