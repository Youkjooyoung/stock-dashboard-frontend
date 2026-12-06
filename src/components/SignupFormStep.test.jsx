import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import api from '../api/axiosInstance';
import SignupFormStep from './SignupFormStep';

vi.mock('../api/axiosInstance', () => ({ default: { post: vi.fn() }, serverMessage: () => undefined }));
vi.mock('../hooks/useToast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));

const RESPONSES = { '/auth/check-email': { exists: false }, '/auth/check-deleted': { deleted: false }, '/auth/signup': {} };

describe('SignupFormStep', () => {
  it('주소는 받지 않고, 가입 요청에도 주소 필드가 없다', async () => {
    api.post.mockImplementation(path => Promise.resolve({ data: RESPONSES[path] }));
    const onComplete = vi.fn();
    render(
      <MemoryRouter>
        <SignupFormStep certInfo={{ name: '홍길동', phone: '01012345678', impUid: 'imp_1' }} onComplete={onComplete} />
      </MemoryRouter>
    );
    expect(screen.queryByLabelText(/주소/)).toBeNull();
    expect(screen.getByLabelText('휴대폰 번호')).toHaveValue('010-1234-5678'); // 보이는 값만 나눈다

    await userEvent.type(screen.getByLabelText(/이메일\(아이디\)/), 'new@test.com');
    await userEvent.click(screen.getByRole('button', { name: '중복 확인' }));
    await screen.findByText('✓ 사용 가능한 이메일이에요.');
    await userEvent.type(document.getElementById('signup-password'), 'Abcdef1!'); // '비밀번호 확인' 칸과 이름이 겹친다
    await userEvent.type(screen.getByLabelText(/비밀번호 확인/), 'Abcdef1!');
    await userEvent.type(screen.getByLabelText(/닉네임/), '개미투자');
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: '회원가입 완료' }));

    await vi.waitFor(() => expect(onComplete).toHaveBeenCalledWith('new@test.com'));
    const body = api.post.mock.calls.find(([path]) => path === '/auth/signup')[1];
    expect(body).toEqual({ email: 'new@test.com', password: 'Abcdef1!', name: '홍길동', phone: '01012345678', nickname: '개미투자', impUid: 'imp_1' });
    expect(body).not.toHaveProperty('address');
    expect(body).not.toHaveProperty('addressDetail');
  });
});
