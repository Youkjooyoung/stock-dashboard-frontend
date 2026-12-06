// 챗봇 질문에 나온 종목을 찾아, 사이트가 가진 시세(공공데이터 종가)를 질문과 함께 보낸다.
import type { StockPrice } from '../types';

const MAX_STOCKS = 2;
const HISTORY_DAYS = 20;

const won = (v: number | undefined) => `${Number(v || 0).toLocaleString('ko-KR')}`;
const mmdd = (basDt: string) => `${String(basDt).slice(4, 6)}/${String(basDt).slice(6, 8)}`;

// 질문에 이름(2글자 이상)이나 6자리 코드가 들어 있는 종목. 긴 이름을 먼저 맞춰 '삼성전자우'가 '삼성전자'에 먹히지 않게 한다.
export function findMentionedStocks(question: string, stocks: StockPrice[]): StockPrice[] {
  const found: StockPrice[] = [];
  const sorted = [...stocks].sort((a, b) => (b.itmsNm?.length || 0) - (a.itmsNm?.length || 0));
  let rest = question;
  for (const s of sorted) {
    if (found.length >= MAX_STOCKS) break;
    const byName = s.itmsNm && s.itmsNm.length >= 2 && rest.includes(s.itmsNm);
    const byCode = s.srtnCd && rest.includes(s.srtnCd);
    if (byName || byCode) {
      found.push(s);
      if (byName) rest = rest.split(s.itmsNm).join(' ');
    }
  }
  return found;
}

// matches: [{ stock, history }] (history = 날짜 오름차순 일별 시세). 맞는 종목이 없으면 질문만 보낸다.
export function buildChatPrompt(question: string, matches: { stock: StockPrice; history: StockPrice[] }[]): string {
  if (matches.length === 0) return question;
  const blocks = matches.map(({ stock, history }) => {
    const recent = history.slice(-HISTORY_DAYS).map(d => `${mmdd(d.basDt)} ${won(d.clpr)}`).join(', ');
    return [
      `${stock.itmsNm}(${stock.srtnCd}, ${stock.mrktCtg || '-'}) · 기준일 ${mmdd(stock.basDt)}`,
      `- 종가 ${won(stock.clpr)}원 (시가 ${won(stock.mkp)} / 고가 ${won(stock.hipr)} / 저가 ${won(stock.lopr)}), 거래량 ${won(stock.trqu)}주`,
      recent ? `- 최근 ${Math.min(history.length, HISTORY_DAYS)}영업일 종가: ${recent}` : null,
    ].filter(Boolean).join('\n');
  });
  return `[이 사이트의 시세 데이터 · 공공데이터포털 일별 종가, 실시간 아님]
${blocks.join('\n\n')}

위 데이터를 우선 근거로 답하고, 데이터에 없는 내용은 일반 지식이라고 밝혀 주십시오.

질문: ${question}`;
}
