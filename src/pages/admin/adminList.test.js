import { describe, it, expect } from 'vitest';
import { paginate, PER_PAGE } from './adminList';

describe('paginate', () => {
  it('현재 페이지가 끝을 넘으면 마지막 페이지를 돌려준다', () => {
    const list = Array.from({ length: PER_PAGE + 3 }, (_, i) => i);
    expect(paginate(list, 2)).toEqual([PER_PAGE, PER_PAGE + 1, PER_PAGE + 2]);
    expect(paginate(list.slice(0, 10), 2)).toEqual(list.slice(0, 10));
  });
});
