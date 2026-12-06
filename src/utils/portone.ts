// PortOne(아임포트) v1 휴대폰 본인인증. 스크립트는 화면이 열릴 때 미리 불러 둔다(팝업은 클릭 안에서 바로 열려야 막히지 않는다).
const SCRIPT_SRC = 'https://cdn.iamport.kr/v1/iamport.js';
const CHANNEL_KEY = 'channel-key-9d22f33f-5c96-4c09-ace1-957763da1b9e';

interface CertResponse { success: boolean; imp_uid?: string; error_msg?: string }
interface Imp {
    init(key: string | undefined): void;
    certification(params: Record<string, unknown>, callback: (rsp: CertResponse) => void): void;
}

export function loadPortOne() {
    if (document.querySelector(`script[src="${SCRIPT_SRC}"]`)) return;
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    document.head.appendChild(script);
}

/** 본인인증 팝업을 열고 impUid 를 돌려준다. 실패·취소면 화면에 보여 줄 문구로 reject 한다. */
export function requestCertification(): Promise<string> {
    const IMP = (window as unknown as { IMP?: Imp }).IMP;
    if (!IMP) return Promise.reject(new Error('본인인증 모듈 로딩 중입니다. 잠시 후 다시 시도해 주십시오.'));
    IMP.init(import.meta.env.VITE_PORTONE_IMP_KEY);
    return new Promise((resolve, reject) => {
        IMP.certification({ merchant_uid: `cert_${Date.now()}`, channel_key: CHANNEL_KEY, popup: true }, (rsp) => {
            if (rsp.success && rsp.imp_uid) resolve(rsp.imp_uid);
            else reject(new Error(rsp.error_msg || '본인인증이 실패했습니다.')); // 취소·실패 이유는 PortOne 이 알려 준다
        });
    });
}
