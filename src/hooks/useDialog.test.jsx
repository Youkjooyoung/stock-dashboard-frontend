import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import useDialog from './useDialog';

function Dialog({ onClose, label }) {
  const ref = useDialog(true, onClose);
  return (
    <div ref={ref} role="dialog" aria-label={label}>
      <button>{label}-첫째</button>
      <button>{label}-끝</button>
    </div>
  );
}

describe('useDialog', () => {
  it('열리면 안으로 포커스, Esc 로 닫기, 닫히면 원래 자리로 포커스·스크롤 복구', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const onClose = vi.fn();
    const { getByText, unmount } = render(<Dialog onClose={onClose} label="a" />);
    expect(document.activeElement).toBe(getByText('a-첫째'));
    expect(document.documentElement.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    unmount();
    expect(document.activeElement).toBe(opener);
    expect(document.documentElement.style.overflow).toBe('');
    opener.remove();
  });

  it('Tab 은 모달 안에서만 돈다', () => {
    const { getByText } = render(<Dialog onClose={() => {}} label="b" />);
    getByText('b-끝').focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(getByText('b-첫째'));
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(getByText('b-끝'));
  });

  it('겹쳐 열리면 맨 위 모달만 Esc 로 닫힌다', () => {
    const lower = vi.fn(), upper = vi.fn();
    render(<><Dialog onClose={lower} label="아래" /><Dialog onClose={upper} label="위" /></>);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(upper).toHaveBeenCalledTimes(1);
    expect(lower).not.toHaveBeenCalled();
  });
});
