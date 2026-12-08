import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axiosInstance';
import useAuthStore from '../store/authStore';
import OAuthCallbackPage from './OAuthCallbackPage';
import SocialSignupPage from './SocialSignupPage';

vi.mock('../api/axiosInstance', () => ({
  default: { post: vi.fn() },
  serverMessage: err => err?.response?.data?.message,
}));
const showToast = vi.fn();
vi.mock('../hooks/useToast', () => ({ useToast: () => ({ showToast }) }));
vi.mock('../utils/oauthState', () => ({ consumeOAuthState: () => true }));

const STATE = { signupToken: 'tok-1', provider: 'kakao', suggestedNickname: '개미투자' };
const ShowState = () => <pre data-testid="state">{JSON.stringify(useLocation().state)}</pre>;

function renderSignup(state = STATE) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/signup/social', state }]}>
      <Routes>
        <Route path="/signup/social" element={<SocialSignupPage />} />
        <Route path="/login" element={<p>로그인 화면</p>} />
        <Route path="/" element={<p>홈 화면</p>} />
      </Routes>
    </MemoryRouter>
  );
}

const httpError = (status, message) => Object.assign(new Error(message), { response: { status, data: { message } } });

async function submit() {
  await userEvent.click(screen.getByRole('checkbox'));
  await userEvent.click(screen.getByRole('button', { name: '휴대폰 본인인증하고 가입하기' }));
}

beforeEach(() => {
  window.IMP = { init: vi.fn(), certification: (_params, cb) => cb({ success: true, imp_uid: 'imp_1' }) };
  useAuthStore.setState({ user: null, token: null, role: 'USER' });
});
afterEach(() => { vi.clearAllMocks(); delete window.IMP; localStorage.clear(); });

describe('소셜 첫 가입', () => {
  it('exchange 가 signupRequired 를 주면 로그인하지 않고, 가입 토큰을 주소가 아닌 화면 상태로 넘긴다', async () => {
    api.post.mockResolvedValue({ data: { signupRequired: true, signupToken: 'tok-1', provider: 'KAKAO', suggestedNickname: '개미투자' } });
    window.history.replaceState(null, '', '/oauth/kakao?code=c1&state=s1');
    render(
      <MemoryRouter initialEntries={['/oauth/kakao']}>
        <Routes>
          <Route path="/oauth/kakao" element={<OAuthCallbackPage />} />
          <Route path="/signup/social" element={<ShowState />} />
        </Routes>
      </MemoryRouter>
    );
    const shown = JSON.parse((await screen.findByTestId('state')).textContent);
    expect(shown).toEqual({ signupToken: 'tok-1', provider: 'kakao', suggestedNickname: '개미투자' });
    expect(api.post).toHaveBeenCalledWith('/auth/kakao/exchange', { code: 'c1', state: 's1' });
    expect(useAuthStore.getState().token).toBeNull();
    expect(window.location.search).toBe(''); // code 도 주소에서 지운다
  });

  it('네이버는 /oauth/naver 로 돌아와 code 와 state 를 함께 보내고, 로그인하면 provider 를 naver 로 남긴다', async () => {
    api.post.mockResolvedValue({ data: { accessToken: 'at', email: 'ant@naver.com', nickname: '개미', role: 'USER', userId: 3 } });
    window.history.replaceState(null, '', '/oauth/naver?code=c2&state=s2');
    render(
      <MemoryRouter initialEntries={['/oauth/naver']}>
        <Routes>
          <Route path="/oauth/naver" element={<OAuthCallbackPage />} />
          <Route path="/" element={<p>홈 화면</p>} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText('홈 화면')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/naver/exchange', { code: 'c2', state: 's2' });
    expect(localStorage.getItem('provider')).toBe('naver');
  });

  it('본인인증 후 가입 토큰·impUid·닉네임을 보내고, 성공하면 로그인해서 홈으로 간다', async () => {
    api.post.mockResolvedValue({ data: { accessToken: 'at', email: 'kakao@test.com', nickname: '개미투자', role: 'USER', userId: 7 } });
    renderSignup();
    expect(screen.getByLabelText(/닉네임/)).toHaveValue('개미투자'); // 소셜 닉네임으로 미리 채운다
    await submit();
    expect(await screen.findByText('홈 화면')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith('/auth/social/signup', { signupToken: 'tok-1', impUid: 'imp_1', nickname: '개미투자' });
    expect(useAuthStore.getState()).toMatchObject({ user: 'kakao@test.com', token: 'at' });
    expect(localStorage.getItem('provider')).toBe('kakao');
  });

  it('닉네임 형식이 틀리거나 약관에 동의하지 않으면 본인인증을 열지 않는다', async () => {
    const certification = vi.fn();
    window.IMP.certification = certification;
    renderSignup({ ...STATE, suggestedNickname: 'a!' });
    await userEvent.click(screen.getByRole('button', { name: '휴대폰 본인인증하고 가입하기' }));
    expect(screen.getByText('특수문자는 사용할 수 없습니다.')).toBeInTheDocument();
    expect(screen.getByLabelText(/닉네임/)).toHaveFocus();
    expect(screen.getByText('이용약관에 동의해 주십시오.')).toBeInTheDocument();
    expect(certification).not.toHaveBeenCalled();
  });

  it.each([
    [403, '만 14세 미만은 가입할 수 없습니다.'],
    [410, '가입 시간이 지났습니다. 소셜 로그인을 다시 해 주십시오.'],
  ])('%i 이면 서버 문구를 보여 주고 가입 토큰을 버린 채 로그인 화면으로 간다', async (status, message) => {
    api.post.mockRejectedValue(httpError(status, message));
    renderSignup();
    await submit();
    expect(await screen.findByText('로그인 화면')).toBeInTheDocument();
    expect(showToast).toHaveBeenCalledWith(message, 'error');
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('409(닉네임 중복)는 닉네임 칸에 보여 주고 화면에 남는다', async () => {
    api.post.mockRejectedValue(httpError(409, '이미 사용 중인 닉네임입니다.'));
    renderSignup();
    await submit();
    expect(await screen.findByText('이미 사용 중인 닉네임입니다.')).toBeInTheDocument();
    expect(screen.getByLabelText(/닉네임/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('400(본인인증 실패 등)은 닉네임 칸이 아니라 토스트로 이유를 보여 주고 화면에 남는다', async () => {
    api.post.mockRejectedValue(httpError(400, '본인인증이 완료되지 않았습니다.'));
    renderSignup();
    await submit();
    await vi.waitFor(() => expect(showToast).toHaveBeenCalledWith('본인인증이 완료되지 않았습니다.', 'error'));
    expect(screen.getByLabelText(/닉네임/)).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('로그인 화면')).not.toBeInTheDocument();
  });

  it('같은 사람이 이미 가입했으면 기존 계정 안내를 보여 준다(다시 가입 버튼 없음)', async () => {
    api.post.mockResolvedValue({ data: { existingMember: true, existingProvider: 'EMAIL', existingMaskedEmail: 'ho***@naver.com' } });
    renderSignup();
    await submit();
    expect(await screen.findByText(/ho\*\*\*@naver\.com/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '로그인하러 가기' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '다른 계정으로 가입' })).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('가입 토큰 없이 주소로 들어오면 로그인 화면으로 보낸다', () => {
    renderSignup(null);
    expect(screen.getByText('로그인 화면')).toBeInTheDocument();
  });
});
