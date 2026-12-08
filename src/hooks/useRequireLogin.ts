import { useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

// 비회원이 회원 기능을 누르면 안내하고 로그인 화면으로 보낸다(로그인 뒤 지금 화면으로 돌아온다). 로그인 상태면 true.
export default function useRequireLogin() {
  const token = useAuthStore(s => s.token);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return ({ replace = false }: { replace?: boolean } = {}) => {
    if (token) return true;
    window.alert('로그인 후 이용 가능합니다.');
    navigate('/login', { replace, state: { from: pathname } });
    return false;
  };
}
