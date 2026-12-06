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

// 첨부 이미지. url 은 1시간만 유효한 S3 서명 주소라 오래 들고 있지 않는다.
export interface UploadedImage {
  imageId: number;
  url: string;
}

export type InquiryCategory = 'ACCOUNT' | 'MARKET' | 'AI' | 'PORTFOLIO' | 'BUG' | 'ETC';

// 서버 InquiryDto (1:1 문의). userEmail 은 관리자 목록에만 온다.
export interface Inquiry {
  inquiryId: number;
  category: InquiryCategory | null;
  title: string;
  content: string;
  status: 'OPEN' | 'ANSWERED';
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  images: UploadedImage[];
  answerImages: UploadedImage[];
  userEmail?: string;
}

// 서버 NoticeDto (공지사항)
export interface Notice {
  noticeId: number;
  title: string;
  content: string;
  pinned: 'Y' | 'N';
  source: string; // 'SYSTEM' 이면 자동화가 올린 글
  createdAt: string;
  images: UploadedImage[];
}
