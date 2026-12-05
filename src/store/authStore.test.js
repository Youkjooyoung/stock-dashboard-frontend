import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../api/axiosInstance', () => ({
	default: {
		post: vi.fn().mockResolvedValue({ data: {} }),
	},
}));

describe('authStore', () => {
	let useAuthStore;
	let api;
	let getAccessToken;

	beforeEach(async () => {
		vi.resetModules();
		const apiModule = await import('../api/axiosInstance');
		api = apiModule.default;
		api.post.mockClear();
		const mod = await import('./authStore');
		useAuthStore = mod.default;
		({ getAccessToken } = await import('../api/tokenStore'));
	});

	describe('초기 상태', () => {
		it('localStorage가 비어 있으면 token/user는 null, role은 USER 기본값', () => {
			const state = useAuthStore.getState();
			expect(state.token).toBeNull();
			expect(state.user).toBeNull();
			expect(state.role).toBe('USER');
		});

		it('[보안] 액세스 토큰은 localStorage 에서 복원하지 않고 예전 값은 지운다(새로고침 때는 쿠키로 다시 받음)', async () => {
			localStorage.setItem('accessToken', 'persisted-access-token');
			localStorage.setItem('userEmail', 'persist@example.com');
			localStorage.setItem('userRole', 'ADMIN');

			vi.resetModules();
			const mod = await import('./authStore');
			const state = mod.default.getState();

			expect(state.token).toBeNull();
			expect(localStorage.getItem('accessToken')).toBeNull();
			expect(state.user).toBe('persist@example.com');
			expect(state.role).toBe('ADMIN');
		});
	});

	describe('setAuth', () => {
		it('스토어 상태와 localStorage를 동시에 갱신한다', () => {
			useAuthStore.getState().setAuth(
				'user@example.com',
				'access-token-123',
				42,
				'USER'
			);

			const state = useAuthStore.getState();
			expect(state.user).toBe('user@example.com');
			expect(state.token).toBe('access-token-123');
			expect(state.role).toBe('USER');

			// [보안] 액세스 토큰은 메모리(tokenStore)에만 둔다
			expect(localStorage.getItem('accessToken')).toBeNull();
			expect(getAccessToken()).toBe('access-token-123');
			// [보안] 리프레시 토큰은 HttpOnly 쿠키로만 다룬다
			expect(localStorage.getItem('refreshToken')).toBeNull();
			expect(localStorage.getItem('userEmail')).toBe('user@example.com');
			expect(localStorage.getItem('userId')).toBe('42');
			expect(localStorage.getItem('userRole')).toBe('USER');
		});

		it('role 인자를 생략하면 USER로 저장된다', () => {
			useAuthStore.getState().setAuth(
				'default@example.com',
				'a',
				1
			);
			expect(useAuthStore.getState().role).toBe('USER');
			expect(localStorage.getItem('userRole')).toBe('USER');
		});

		it('ADMIN 권한도 그대로 저장된다', () => {
			useAuthStore.getState().setAuth(
				'admin@example.com',
				'a',
				1,
				'ADMIN'
			);
			expect(useAuthStore.getState().role).toBe('ADMIN');
			expect(localStorage.getItem('userRole')).toBe('ADMIN');
		});

		it('userId가 falsy(0, undefined)이면 localStorage에 userId를 쓰지 않는다', () => {
			useAuthStore.getState().setAuth('x@y.com', 'a', 0, 'USER');
			expect(localStorage.getItem('userId')).toBeNull();
		});
	});

	describe('logout', () => {
		it('/auth/logout POST(쿠키는 브라우저가 붙임) 후 storage를 정리한다', async () => {
			useAuthStore.getState().setAuth('u@ex.com', 'at', 7, 'USER');

			await useAuthStore.getState().logout();

			expect(api.post).toHaveBeenCalledWith('/auth/logout', {});
			expect(localStorage.getItem('accessToken')).toBeNull();
			expect(localStorage.getItem('refreshToken')).toBeNull();
			expect(localStorage.getItem('userEmail')).toBeNull();
			expect(localStorage.getItem('userId')).toBeNull();
			expect(localStorage.getItem('userRole')).toBeNull();

			const state = useAuthStore.getState();
			expect(state.token).toBeNull();
			expect(state.user).toBeNull();
			expect(state.role).toBe('USER');
		});

		it('[보안] 예전 버전이 localStorage 에 남긴 리프레시 토큰은 시작할 때 지운다', async () => {
			localStorage.setItem('refreshToken', 'legacy');
			vi.resetModules();
			await import('./authStore');
			expect(localStorage.getItem('refreshToken')).toBeNull();
		});

		it('[보안] 이전 사용자의 서버 데이터 캐시·알림 배지·아바타를 지운다(다음 로그인 사용자에게 안 보이게)', async () => {
			const { queryClient } = await import('../api/queryClient');
			const useAlertStore = (await import('./alertStore')).default;
			queryClient.setQueryData(['portfolio'], [{ ticker: '005930' }]);
			useAlertStore.getState().increment();
			localStorage.setItem('userAvatar', 'https://x/a.png');
			sessionStorage.setItem('forcePwChange', 'Y');

			await useAuthStore.getState().logout();

			expect(queryClient.getQueryData(['portfolio'])).toBeUndefined();
			expect(useAlertStore.getState().badgeCount).toBe(0);
			expect(localStorage.getItem('userAvatar')).toBeNull();
			expect(sessionStorage.getItem('forcePwChange')).toBeNull();
		});

		it('로그아웃하면 상태를 비운다', async () => {
			useAuthStore.setState({ token: 'at', user: 'u@x.com', role: 'USER' });

			await useAuthStore.getState().logout();

			expect(useAuthStore.getState().token).toBeNull();
			expect(useAuthStore.getState().user).toBeNull();
		});

		it('API가 실패해도 로컬 storage/state는 반드시 정리된다', async () => {
			api.post.mockRejectedValueOnce(new Error('network down'));
			const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

			useAuthStore.getState().setAuth('x@y.com', 'at', 1, 'USER');

			await expect(useAuthStore.getState().logout()).resolves.toBeUndefined();

			expect(localStorage.getItem('accessToken')).toBeNull();
			expect(useAuthStore.getState().token).toBeNull();
			consoleSpy.mockRestore();
		});
	});
});
