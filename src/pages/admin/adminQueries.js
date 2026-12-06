import { useQuery, useQueryClient } from '@tanstack/react-query';
import api, { serverMessage } from '../../api/axiosInstance';
import { useToast } from '../../hooks/useToast';

// 관리자 화면의 서버 데이터는 모두 ['admin', 경로, 파라미터] 아래에 둔다.
export const ADMIN_KEY = ['admin'];
export const adminKey = (path, params) => [...ADMIN_KEY, path, params ?? null];

// 응답 모양은 화면마다 달라 data 는 any 로 둔다(.tsx 에서 받는 쪽이 타입을 적는다)
/** @returns {import('@tanstack/react-query').UseQueryResult<any>} */
export function useAdminQuery(path, params, options) {
  return useQuery({
    queryKey: adminKey(path, params),
    queryFn: () => api.get(path, { params }).then(r => r.data),
    ...options,
  });
}

// 관리자 작업을 실행한다. 성공하면 안내하고 관리자 데이터 전체(+ extraKey)를 다시 받는다.
// 회원 잠금 해제처럼 한 화면의 변경이 통계 숫자에도 영향을 주기 때문이다. 성공 여부를 돌려준다.
export function useAdminRun(extraKey) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  return async (request, okMessage, failMessage = '처리하지 못했습니다.') => {
    try {
      await request();
      if (okMessage) showToast(okMessage, 'success');
      queryClient.invalidateQueries({ queryKey: ADMIN_KEY });
      if (extraKey) queryClient.invalidateQueries({ queryKey: extraKey });
      return true;
    } catch (err) {
      // 자기 자신·마지막 관리자 권한 변경 같은 것은 서버가 이유와 함께 거부한다.
      showToast(serverMessage(err) || failMessage, 'error');
      return false;
    }
  };
}
