import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axiosInstance';
import { requestCertification } from '../utils/portone';
import IdentityVerifyModal from './IdentityVerifyModal';

vi.mock('../api/axiosInstance', () => ({
  default: { post: vi.fn() },
  serverMessage: err => err?.response?.data?.message,
}));
vi.mock('../utils/portone', () => ({ loadPortOne: vi.fn(), requestCertification: vi.fn() }));

afterEach(() => vi.clearAllMocks());

const open = (onVerified = vi.fn()) => {
  render(<IdentityVerifyModal onVerified={onVerified} onClose={vi.fn()} />);
  return onVerified;
};
const verify = () => userEvent.click(screen.getByRole('button', { name: '휴대폰 본인인증' }));

describe('본인인증 창 (공통 PortOne 모듈 사용)', () => {
  it('인증하면 impUid 를 서버에 보내고 받은 verifyToken 을 넘긴다', async () => {
    requestCertification.mockResolvedValue('imp_1');
    api.post.mockResolvedValue({ data: { verifyToken: 'vt-1' } });
    const onVerified = open();
    await verify();
    await vi.waitFor(() => expect(onVerified).toHaveBeenCalledWith('vt-1'));
    expect(api.post).toHaveBeenCalledWith('/auth/verify-identity', { impUid: 'imp_1' });
  });

  it('취소·실패면 PortOne 이 알려 준 이유를 보여 주고 다시 누를 수 있다', async () => {
    requestCertification.mockRejectedValue(new Error('사용자가 본인인증을 취소했습니다.'));
    open();
    await verify();
    expect(await screen.findByText('사용자가 본인인증을 취소했습니다.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '휴대폰 본인인증' })).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('서버가 거절하면 서버가 보낸 이유를 보여 준다', async () => {
    requestCertification.mockResolvedValue('imp_1');
    api.post.mockRejectedValue({ response: { status: 400, data: { message: '본인인증 정보가 회원 정보와 다릅니다.' } } });
    const onVerified = open();
    await verify();
    expect(await screen.findByText('본인인증 정보가 회원 정보와 다릅니다.')).toBeInTheDocument();
    expect(onVerified).not.toHaveBeenCalled();
  });
});
