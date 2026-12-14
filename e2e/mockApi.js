// E2E 용 가짜 백엔드. 앱이 부르는 API 를 브라우저에서 가로채 정해진 응답을 돌려준다.
export const API_HOST = 'http://api.e2e.test';

export const STOCKS = [
  { itemId: 1, srtnCd: '005930', itmsNm: '삼성전자', mrktCtg: 'KOSPI', basDt: '20261204', mkp: 70000, clpr: 71400, hipr: 71800, lopr: 69900, trqu: 1200000 },
  { itemId: 2, srtnCd: '000660', itmsNm: 'SK하이닉스', mrktCtg: 'KOSPI', basDt: '20261204', mkp: 200000, clpr: 196000, hipr: 201000, lopr: 195000, trqu: 800000 },
  { itemId: 3, srtnCd: '035720', itmsNm: '카카오', mrktCtg: 'KOSDAQ', basDt: '20261204', mkp: 40000, clpr: 40000, hipr: 40500, lopr: 39800, trqu: 300000 },
];

export const SIGNALS = [
  { type: 'NEW_HIGH_52W', itemId: 1, srtnCd: '005930', itmsNm: '삼성전자', mrktCtg: 'KOSPI', clpr: 71400, changeRate: 2.15, value: 71000, basDt: '20261204' },
  { type: 'VOLUME_SURGE', itemId: 3, srtnCd: '035720', itmsNm: '카카오', mrktCtg: 'KOSDAQ', clpr: 40000, changeRate: -0.5, value: 4.2, basDt: '20261204' },
];

export const PORTFOLIO = [
  { portfolioId: 1, ticker: '005930', stockName: '삼성전자', quantity: 10, buyPrice: 65000, buyDate: '2026-11-02' },
  { portfolioId: 2, ticker: '000660', stockName: 'SK하이닉스', quantity: 2, buyPrice: 210000, buyDate: '2026-11-10' },
];

// 종목별 일별 시세 20개(날짜 오름차순, 마지막이 STOCKS 값)
function history(ticker) {
  const s = STOCKS.find(x => x.srtnCd === ticker) ?? STOCKS[0];
  const past = Array.from({ length: 19 }, (_, i) => {
    const k = 1 - (19 - i) * 0.004;
    const r = (v) => Math.round(v * k);
    return { ...s, basDt: `202611${String(i + 5).padStart(2, '0')}`, mkp: r(s.mkp), clpr: r(s.clpr), hipr: r(s.hipr), lopr: r(s.lopr) };
  });
  return [...past, s];
}

// 첨부 이미지: 1x1 PNG. 앱 CSP 의 img-src 가 data: 를 허용한다.
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
export const image = (imageId) => ({ imageId, url: PIXEL });

// exp 가 먼 미래인 가짜 JWT(앱은 exp 만 읽는다)
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
export const TOKEN = `${b64({ alg: 'none' })}.${b64({ sub: 'e2e@test.com', exp: 4102444800 })}.sig`;

/**
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<{ calls: {method: string, path: string, body: any}[] }>} 받은 요청 기록
 */
export async function mockApi(page, { watchlist = [], role = 'USER', inquiries = [], notices = [] } = {}) {
  const calls = [];
  const watched = new Set(watchlist);
  const inquiryList = [...inquiries];
  const noticeList = [...notices];

  await page.route((url) => url.origin === API_HOST, async (route) => {
    const req = route.request();
    const method = req.method();
    const path = new URL(req.url()).pathname.replace(/^\/api/, '');
    const multipart = (req.headers()['content-type'] || '').startsWith('multipart/form-data');
    calls.push({ method, path, body: multipart ? req.postData() : req.postDataJSON?.() ?? null, contentType: req.headers()['content-type'] });
    const json = (body, status = 200) => route.fulfill({ status, json: body });

    if (path === '/auth/login') {
      const { password } = req.postDataJSON();
      return password === 'Passw0rd!'
        ? json({ accessToken: TOKEN, userId: 1, role })
        : json({ message: '이메일 또는 비밀번호가 틀렸습니다.' }, 400); // 백엔드와 같은 상태 코드
    }
    if (path === '/auth/refresh') return json({ message: '로그인이 필요합니다.' }, 401);
    if (path === '/auth/logout') return json({});
    if (path === '/stock/prices') return json(STOCKS);
    if (path === '/stock/signals') return json(SIGNALS);
    const h = path.match(/^\/stock\/prices\/(\w+)(\/range)?$/);
    if (h) return json(history(h[1]));
    if (path === '/portfolio') return json(PORTFOLIO);
    if (path === '/user/watchlist') return json([...watched]);
    if (path === '/user/watchlist/detail') return json(STOCKS.filter(s => watched.has(s.itemId)));
    const w = path.match(/^\/user\/watchlist\/(\d+)$/);
    if (w) {
      if (method === 'POST') watched.add(Number(w[1])); else watched.delete(Number(w[1]));
      return json({});
    }
    if (path === '/inquiries' && method === 'POST') {
      // 보낸 본문과 이미지 장수를 그대로 돌려준다(본문 속 [이미지N] 자리 확인용)
      const sent = req.postData() ?? '';
      const content = sent.match(/name="content"\r\n\r\n([\s\S]*?)\r\n--/)?.[1] ?? '';
      const images = Array.from({ length: sent.split('filename=').length - 1 }, (_, i) => image(i + 1));
      inquiryList.unshift({ inquiryId: 100, category: 'BUG', title: '새로 보낸 문의', content, status: 'OPEN', answer: null, answeredAt: null, createdAt: '2026-12-06T10:00:00', images, answerImages: [] });
      return json(inquiryList[0]);
    }
    if (path === '/inquiries' || path === '/admin/inquiries') {
      const q = new URL(req.url()).searchParams;
      return json(inquiryList.filter(i => (!q.get('status') || i.status === q.get('status')) && (!q.get('category') || i.category === q.get('category'))));
    }
    if (/^\/admin\/inquiries\/\d+\/answer$/.test(path)) return json({ message: '답변을 저장했습니다.' });
    if (path === '/notices') return json(noticeList);
    if (path === '/admin/notices' && method === 'POST') {
      // 보낸 multipart 필드로 공지를 만든다
      const sent = req.postData() ?? '';
      const field = (name) => sent.match(new RegExp(`name="${name}"\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--`))?.[1] ?? '';
      const images = Array.from({ length: sent.split('filename=').length - 1 }, (_, i) => image(i + 1));
      noticeList.unshift({ noticeId: 200, title: field('title'), content: field('content'), pinned: field('pinned') === 'true' ? 'Y' : 'N', source: 'ADMIN', createdAt: '2026-12-06T10:00:00', images });
      return json(noticeList[0]);
    }
    if (/^\/admin\/notices\/\d+$/.test(path)) return json({});
    if (path === '/user/info') return json({ email: 'e2e@test.com', nickname: '테스터', createdAt: '2026-01-01' });
    if (path === '/ai/usage' || path === '/user/invest-style') return json({});
    if (method === 'GET') return json([]); // 뉴스·공지·알림·문의·채팅 등 목록은 비어 있음
    return json({ message: `e2e mock 없음: ${method} ${path}` }, 404); // 웹소켓(SockJS) 접속도 여기서 거절된다
  });

  return { calls };
}

export async function login(page, email = 'e2e@test.com', password = 'Passw0rd!') {
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호', { exact: true }).fill(password);
  await page.getByRole('button', { name: '로그인', exact: true }).click();
}
