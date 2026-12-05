import { useState } from 'react';

// 인증 화면의 비밀번호 칸 + 보기/숨기기 버튼. 나머지 속성(id·value·onChange·autoComplete 등)은 input 에 그대로 넘긴다.
export default function PasswordInput({ invalid = false, ...inputProps }) {
  const [show, setShow] = useState(false);
  return (
    <div className="auth-input-row">
      <input
        {...inputProps}
        className={`auth-input ${invalid ? 'error' : ''}`}
        type={show ? 'text' : 'password'}
        aria-invalid={invalid || undefined}
      />
      <button
        type="button"
        className="auth-input-eye"
        onClick={() => setShow(s => !s)}
        aria-label={show ? '비밀번호 숨기기' : '비밀번호 보기'}
        aria-pressed={show}>
        {show ? '🙈' : '👁'}
      </button>
    </div>
  );
}
