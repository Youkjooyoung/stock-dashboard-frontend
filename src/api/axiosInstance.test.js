import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('axios', () => {
  const instance = { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } };
  return { default: { create: vi.fn(() => instance), post: vi.fn() } };
});

describe('tryRefresh (토큰 갱신 요청)', () => {
  let axios;
  beforeEach(async () => {
    vi.resetModules();
    axios = (await import('axios')).default;
    axios.post.mockReset();
  });

  it('[회귀] 빈 JSON 본문으로 보낸다(null 이면 폼 형식이 돼 서버가 415 로 거부한다)', async () => {
    axios.post.mockResolvedValue({ data: { accessToken: 'new-a' } });
    const { tryRefresh } = await import('./axiosInstance');
    const { getAccessToken } = await import('./tokenStore');

    await expect(tryRefresh()).resolves.toBe('new-a');

    const [url, body, config] = axios.post.mock.calls[0];
    expect(url).toMatch(/\/api\/auth\/refresh$/);
    expect(body).toEqual({});
    expect(config).toEqual({ withCredentials: true, timeout: 10000 }); // 서버가 멈춰도 첫 화면이 무한 대기하지 않게
    expect(getAccessToken()).toBe('new-a');
  });
});

describe('응답 인터셉터', () => {
  it('[회귀] /auth/* 요청의 401·403 은 갱신을 시도하지 않고 그대로 돌려준다(로그인 실패 안내가 사라지지 않게)', async () => {
    vi.resetModules();
    const axios = (await import('axios')).default;
    axios.post.mockReset();
    localStorage.setItem('userEmail', 'a@b.c'); // 예전 로그인 흔적이 남아 있어도
    await import('./axiosInstance');
    const onRejected = axios.create.mock.results.at(-1).value.interceptors.response.use.mock.calls.at(-1)[1];

    const err = { config: { url: '/auth/login' }, response: { status: 403, data: { message: '계정이 잠겼습니다.' } } };
    await expect(onRejected(err)).rejects.toBe(err);
    expect(axios.post).not.toHaveBeenCalled(); // /auth/refresh 를 부르지 않음
    localStorage.removeItem('userEmail');
  });

  it('[회귀] 로그인한 적 없는 방문자의 401 은 갱신·로그인 이동 없이 그대로 돌려준다', async () => {
    vi.resetModules();
    const axios = (await import('axios')).default;
    axios.post.mockReset();
    localStorage.removeItem('userEmail');
    await import('./axiosInstance');
    const onRejected = axios.create.mock.results.at(-1).value.interceptors.response.use.mock.calls.at(-1)[1];

    const err = { config: { url: '/user/info' }, response: { status: 401, data: { message: '로그인이 필요합니다.' } } };
    await expect(onRejected(err)).rejects.toBe(err);
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('403(권한 부족)은 로그인 상태여도 토큰을 갱신하지 않고 그대로 돌려준다', async () => {
    vi.resetModules();
    const axios = (await import('axios')).default;
    axios.post.mockReset();
    localStorage.setItem('userEmail', 'a@b.c');
    await import('./axiosInstance');
    const onRejected = axios.create.mock.results.at(-1).value.interceptors.response.use.mock.calls.at(-1)[1];

    const err = { config: { url: '/admin/users' }, response: { status: 403, data: { message: '이 기능을 쓸 권한이 없습니다.' } } };
    await expect(onRejected(err)).rejects.toBe(err);
    expect(axios.post).not.toHaveBeenCalled();
    localStorage.removeItem('userEmail');
  });
});

describe('serverMessage (사용자에게 보여 줄 오류 문구)', () => {
  const axiosErr = (response, code) => ({ isAxiosError: true, code, response });

  it('서버가 보낸 message 를 가장 먼저 쓴다(5xx 여도)', async () => {
    const { serverMessage } = await import('./axiosInstance');
    expect(serverMessage(axiosErr({ status: 409, data: { message: '이미 다른 계정에 연동된 소셜 계정입니다.' } })))
      .toBe('이미 다른 계정에 연동된 소셜 계정입니다.');
    expect(serverMessage(axiosErr({ status: 502, data: { message: '본인인증 서버에 연결하지 못했습니다.' } })))
      .toBe('본인인증 서버에 연결하지 못했습니다.');
  });

  it('message 가 없으면 상황(연결 끊김·시간 초과·용량·요청 과다·서버 장애)에 맞는 문구를 준다', async () => {
    const { serverMessage } = await import('./axiosInstance');
    expect(serverMessage(axiosErr(undefined, 'ERR_NETWORK'))).toMatch(/서버에 연결하지 못했습니다/);
    expect(serverMessage(axiosErr(undefined, 'ECONNABORTED'))).toMatch(/응답이 늦어지고 있습니다/);
    expect(serverMessage(axiosErr({ status: 413, data: '' }))).toMatch(/파일이 너무 큽니다/);
    expect(serverMessage(axiosErr({ status: 429, data: {} }))).toMatch(/요청이 너무 많습니다/);
    expect(serverMessage(axiosErr({ status: 500, data: { timestamp: 1 } }))).toMatch(/서버에 문제가 생겼습니다/);
  });

  it('그 밖의 4xx·취소·일반 오류는 undefined 라 호출부의 기본 문구가 쓰인다', async () => {
    const { serverMessage } = await import('./axiosInstance');
    expect(serverMessage(axiosErr({ status: 404, data: {} }))).toBeUndefined();
    expect(serverMessage(axiosErr(undefined, 'ERR_CANCELED'))).toBeUndefined();
    expect(serverMessage(new Error('x'))).toBeUndefined();
    expect(serverMessage(null)).toBeUndefined();
  });
});
