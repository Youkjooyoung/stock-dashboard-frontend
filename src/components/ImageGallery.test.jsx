import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import ImageGallery from './ImageGallery';

it('서명 주소가 만료돼 그림을 못 받으면 목록을 한 번만 다시 부른다', () => {
  const onExpired = vi.fn();
  render(<ImageGallery images={[{ imageId: 1, url: 'https://s3/a' }, { imageId: 2, url: 'https://s3/b' }]} label="문의 이미지" onExpired={onExpired} />);
  const link = screen.getByRole('link', { name: '문의 이미지 1 크게 보기 (새 탭)' });
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  fireEvent.error(screen.getByAltText('문의 이미지 1'));
  fireEvent.error(screen.getByAltText('문의 이미지 2'));
  expect(onExpired).toHaveBeenCalledTimes(1);
});
