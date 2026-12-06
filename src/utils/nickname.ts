// 닉네임 형식 검사. 맞으면 null, 틀리면 화면에 보여 줄 문구. 중복은 서버가 가입할 때 확인한다.
export function validateNickname(name: string): string | null {
    if (!name.trim()) return '닉네임을 입력해 주십시오.';
    if (/[!@#$%^&*()\-_=+[\]{};':"\\|,.<>/?~`]/.test(name)) return '특수문자는 사용할 수 없습니다.';
    if (!/^[가-힣a-zA-Z0-9]+$/.test(name)) return '한글, 영문, 숫자만 사용 가능합니다.';
    if (/^[가-힣]+$/.test(name)) {
        if (name.length < 2 || name.length > 8) return '한글만 사용 시 2~8자여야 합니다.';
    } else {
        if (name.length < 4 || name.length > 8) return '영문·한글·숫자 혼합 시 4~8자여야 합니다.';
    }
    return null;
}

export const NICKNAME_HINT = '한글만 2~8자, 영문·숫자 포함 4~8자 (특수문자 불가)';
