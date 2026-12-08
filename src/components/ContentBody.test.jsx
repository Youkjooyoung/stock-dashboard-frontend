import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import ContentBody from './ContentBody';

const IMAGES = [{ imageId: 1, url: 'https://s3/a' }, { imageId: 2, url: 'https://s3/b' }];

it('[이미지N] 자리에 이미지를 넣고, 안 쓴 이미지는 아래에, 없는 번호는 글자 그대로', () => {
  const { container } = render(<ContentBody text={'앞[이미지2]뒤[이미지9]<b>x</b>'} images={IMAGES} />);
  const order = [...container.firstChild.childNodes].map(n => (n.tagName === 'BUTTON' ? n.querySelector('img').alt : n.textContent));
  expect(order).toEqual(['앞', '첨부 이미지 2', '뒤', '[이미지9]', '<b>x</b>', '첨부 이미지 1']);
  expect(container.querySelector('b')).toBeNull(); // 본문은 HTML 로 해석하지 않는다
});

it('이미지를 누르면 같은 화면에서 크게 보고, Esc 로 닫으면 누른 자리로 포커스가 돌아간다', async () => {
  const user = userEvent.setup();
  render(<ContentBody text="" images={IMAGES} />);
  const opener = screen.getByRole('button', { name: '첨부 이미지 2 크게 보기' });
  await user.click(opener);
  const dialog = screen.getByRole('dialog', { name: '첨부 이미지 2' });
  expect(within(dialog).getByRole('img')).toHaveAttribute('src', 'https://s3/b');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(opener).toHaveFocus();
});

it('서명 주소가 만료돼 그림을 못 받으면 목록을 한 번만 다시 부른다', () => {
  const onExpired = vi.fn();
  render(<ContentBody text="" images={IMAGES} onExpired={onExpired} />);
  fireEvent.error(screen.getByAltText('첨부 이미지 1'));
  fireEvent.error(screen.getByAltText('첨부 이미지 2'));
  expect(onExpired).toHaveBeenCalledTimes(1);
});

it('rich 공지는 서식을 그리고 문단 안의 [이미지N] 을 이미지로 바꾼다', () => {
  const { container } = render(<ContentBody text="<p><strong>점검</strong>[이미지1]끝</p>" images={IMAGES} rich />);
  expect(container.querySelector('strong').textContent).toBe('점검');
  expect(container.querySelector('p img').getAttribute('alt')).toBe('첨부 이미지 1');
  expect(container.querySelectorAll('img')).toHaveLength(IMAGES.length); // 안 쓴 이미지는 아래에 붙는다
});

it('rich 가 아니거나(1:1 문의) 일반 텍스트 공지면 태그도 글자 그대로 보인다', () => {
  for (const props of [{}, { rich: true }]) {
    const { container, unmount } = render(<ContentBody text={props.rich ? '점검 <b>x</b>' : '<p><b>x</b></p>'} images={[]} {...props} />);
    expect(container.querySelector('b, p')).toBeNull();
    unmount();
  }
});
