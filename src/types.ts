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

// 서버 PortfolioDto (내 보유 종목)
export interface PortfolioItem {
  portfolioId: number;
  ticker: string;
  stockName: string;
  quantity: number;
  buyPrice: number;
  buyDate: string;
}

// 서버 PriceAlertDto (목표가 알림)
export interface PriceAlert {
  alertId: number;
  ticker?: string;
  stockName: string;
  targetPrice: number;
  alertType: 'ABOVE' | 'BELOW';
  isTriggered: 'Y' | 'N';
  triggeredAt?: string;
  createdAt: string;
}
