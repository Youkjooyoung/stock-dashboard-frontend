// 서버 StockPriceDto (공공데이터 일별 시세). 숫자 필드는 서버가 비워 보낼 수 있다.
export interface StockPrice {
  itemId?: number;
  srtnCd: string;
  itmsNm: string;
  mrktCtg?: string;
  basDt: string;
  mkp?: number;
  clpr?: number;
  hipr?: number;
  lopr?: number;
  trqu?: number;
}
