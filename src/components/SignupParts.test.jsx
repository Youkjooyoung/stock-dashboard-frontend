import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import PasswordStrength from './PasswordStrength';
import RecoverAccountModal from './RecoverAccountModal';

describe('PasswordStrength', () => {
  it('비어 있으면 아무것도 안 그린다', () => {
    const { container } = render(<PasswordStrength password="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('가입 규칙을 채우면 강함 이상', () => {
    render(<PasswordStrength password="Abcdef1!" />);
    expect(screen.getByText('강함')).toBeInTheDocument();
  });
});

describe('RecoverAccountModal', () => {
  it('제목으로 이름 붙은 대화상자이고 Esc 로 닫힌다', async () => {
    const onClose = vi.fn();
    render(<RecoverAccountModal email="a@b.com" msg="" loading={false} onRecover={vi.fn()} onClose={onClose} onLogin={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: '탈퇴된 계정 발견' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '취소' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('결과 문구가 있으면 로그인 이동 버튼만 보인다', () => {
    render(<RecoverAccountModal email="a@b.com" msg="임시 비밀번호를 보냈습니다." loading={false} onRecover={vi.fn()} onClose={vi.fn()} onLogin={vi.fn()} />);
    expect(screen.getByText('임시 비밀번호를 보냈습니다.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '계정 복구' })).toBeNull();
    expect(screen.getByRole('button', { name: '로그인 페이지로 이동' })).toBeInTheDocument();
  });
});
