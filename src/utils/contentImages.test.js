import { describe, it, expect } from 'vitest';
import { buildFormData, categoryLabel, checkImages, MAX_IMAGE_BYTES } from './contentImages';

const img = (name, type = 'image/png', size = 10) => new File([new Uint8Array(size)], name, { type });

describe('checkImages', () => {
  it('규칙에 맞으면 null', () => {
    expect(checkImages([img('a.png'), img('b.jpg', 'image/jpeg')], 1)).toBeNull();
  });

  it('남겨 둔 기존 이미지와 합쳐 3장을 넘으면 거절', () => {
    expect(checkImages([img('a.png'), img('b.png')], 2)).toMatch(/3장까지/);
  });

  it('형식·크기를 검사한다', () => {
    expect(checkImages([img('a.pdf', 'application/pdf')], 0)).toMatch(/PNG·JPG·GIF·WEBP/);
    expect(checkImages([img('big.png', 'image/png', MAX_IMAGE_BYTES + 1)], 0)).toMatch(/5MB/);
  });
});

describe('buildFormData', () => {
  it('글 필드는 문자열로, 파일은 images 로 하나씩 넣는다', () => {
    const a = img('a.png'), b = img('b.png');
    const form = buildFormData({ title: '제목', content: '내용', category: 'BUG', pinned: false }, [a, b]);
    expect(form.get('title')).toBe('제목');
    expect(form.get('category')).toBe('BUG');
    expect(form.get('pinned')).toBe('false');
    expect(form.getAll('images').map(f => f.name)).toEqual(['a.png', 'b.png']);
    expect(form.has('keepImageIds')).toBe(false); // 새 글은 보내지 않는다
  });

  it('수정·답변은 남길 기존 이미지 ID 를 하나씩 넣는다', () => {
    const form = buildFormData({ answer: '답' }, [], [7, 9]);
    expect(form.getAll('keepImageIds')).toEqual(['7', '9']);
    expect(form.getAll('images')).toEqual([]);
  });
});

it('categoryLabel: 모르는 값·빈 값은 기타', () => {
  expect(categoryLabel('PORTFOLIO')).toBe('포트폴리오·관심종목');
  expect(categoryLabel(null)).toBe('기타');
});
