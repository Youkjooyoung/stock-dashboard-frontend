import { useState, useRef, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../api/axiosInstance';
import { QUERY_KEYS, fetchStockDetail, useStockPrices } from '../hooks/useQueries';
import { buildChatPrompt, findMentionedStocks } from '../utils/chatPrompt';
import { renderMarkdown } from '../utils/markdownLite';
import styles from '../styles/components/FloatingAiChat.module.css';

// 답변은 지금 동작과 맞춰 둔다(값은 백엔드 AuthService·UserMapper·StockScheduler 기준).
const FAQ_LIST = [
  {
    category: '계정 · 로그인',
    items: [
      {
        q: '로그인이 안 돼요.',
        a: '이메일과 비밀번호를 확인해 주세요.\n같은 곳에서 5번 틀리면 15분 동안 로그인이 막히고, 계정에 실패가 20번 쌓이면 15분 동안 잠겨요. 시간이 지나면 자동으로 풀려요.\n이메일 인증을 마치지 않은 계정도 로그인할 수 없어요.',
      },
      {
        q: '이메일 인증 메일이 안 왔어요.',
        a: '로그인 화면에서 인증 메일을 다시 보낼 수 있어요. 스팸 메일함도 확인해 보세요.\n메일은 계정당 1시간에 3번까지 보낼 수 있어요.',
      },
      {
        q: '비밀번호를 잊어버렸어요.',
        a: '로그인 화면의 "비밀번호 찾기"에서 가입한 이메일을 입력하면 재설정 링크를 보내 드려요.\n링크는 1시간 동안 쓸 수 있어요.',
      },
      {
        q: '비밀번호는 어디서 변경하나요?',
        a: '오른쪽 위 계정 메뉴 > 계정 설정 > 로그인 · 보안에서 변경해요.\n변경하려면 휴대폰 본인인증이 필요해요.',
      },
      {
        q: '카카오 · 구글로 가입하면 비밀번호가 없나요?',
        a: '소셜 로그인으로 가입한 계정은 별도 비밀번호가 없고, 그 소셜 계정으로 로그인해요.',
      },
      {
        q: '소셜 계정 연동은 어디서 하나요?',
        a: '계정 메뉴 > 계정 설정 > 소셜 계정 연동에서 카카오 · 구글을 연동하거나 해제할 수 있어요.',
      },
      {
        q: '프로필 사진은 어떻게 변경하나요?',
        a: '계정 설정 > 기본 정보에서 사진을 누르면 바꿀 수 있어요.\nJPG · PNG · GIF · WEBP를 지원해요.',
      },
      {
        q: '회원 탈퇴는 어떻게 하나요?',
        a: '계정 설정 > 회원 탈퇴에서 본인인증 후 탈퇴해요.\n탈퇴하면 2주 동안 보류되고, 그 뒤 개인정보가 삭제돼요. 보류 중에는 본인인증으로 계정을 되살릴 수 있어요.',
      },
      {
        q: '문의는 어디에 남기나요?',
        a: '계정 설정 > 1:1 문의에서 남길 수 있어요(1시간에 5건까지).\n답변이 달리면 같은 화면에서 확인할 수 있어요.',
      },
    ],
  },
  {
    category: '주식 · 대시보드',
    items: [
      {
        q: '가격은 언제 바뀌나요?',
        a: '시세는 공공데이터포털의 종가 자료라 장이 끝난 뒤 하루 한 번 바뀌어요. 실시간 시세가 아니에요.\n화면 위의 "OO/OO 종가 기준" 표시가 지금 보고 있는 날짜예요.',
      },
      {
        q: '종목 상세 정보는 어떻게 보나요?',
        a: '대시보드 종목 표에서 종목을 누르면 상세 창이 열려요.\n개요 · 차트 · 뉴스 · AI 분석 · 토론 탭이 있어요.',
      },
      {
        q: '과거 차트는 어떻게 보나요?',
        a: '종목 상세 창의 차트 탭에서 봐요. 일 · 주 · 월봉과 이동평균선(5 · 20 · 60일)을 지원하고, 1개월~1년 · 전체 기간을 고를 수 있어요.\n과거 시세는 서버에 모아 둔 기간까지 보여요.',
      },
      {
        q: '종목 관련 뉴스는 어디서 보나요?',
        a: '종목 상세 창의 뉴스 탭에서 그 종목의 최신 뉴스를 볼 수 있어요.\n대시보드 오른쪽에서도 주요 뉴스를 볼 수 있어요.',
      },
      {
        q: '관심종목은 어떻게 추가하나요?',
        a: '종목 표나 상세 창의 ★를 누르면 관심종목에 추가돼요.\n추가한 종목은 상단 "관심종목" 탭에서 모아 볼 수 있어요.',
      },
      {
        q: '종목 비교는 어디서 하나요?',
        a: '상단 "종목 비교" 탭에서 여러 종목의 주가를 함께 비교할 수 있어요.',
      },
      {
        q: '공지사항은 어디서 보나요?',
        a: '상단 "공지사항" 탭에서 운영 안내와 점검 소식을 볼 수 있어요.',
      },
    ],
  },
  {
    category: '포트폴리오 · 알림',
    items: [
      {
        q: '포트폴리오는 어디서 관리하나요?',
        a: '상단 "포트폴리오" 탭에서 종목을 추가 · 수정 · 삭제해요.\n매수가 · 수량 · 매수일을 입력하면 수익률이 계산돼요.',
      },
      {
        q: '포트폴리오 수익률은 어떻게 계산되나요?',
        a: '(현재가 - 매수가) × 보유수량으로 손익을 계산해요.\n현재가는 가장 최근 종가예요.',
      },
      {
        q: '목표가 알림은 어떻게 설정하나요?',
        a: '종목 상세 창의 "목표가 알림"에서 목표가와 조건(이상 / 이하)을 정해요.\n도달하면 화면에 알림이 뜨고, 위쪽 종 모양 아이콘에도 쌓여요.',
      },
      {
        q: '설정한 알림은 어디서 확인 · 삭제하나요?',
        a: '상단 "관심종목" 탭 아래쪽의 목표가 알림 목록에서 확인하고 삭제할 수 있어요.',
      },
    ],
  },
  {
    category: 'AI 분석',
    items: [
      {
        q: 'AI 분석은 어떻게 사용하나요?',
        a: '두 가지 방법이 있어요.\n① 종목 상세 창의 AI 분석 탭\n② 이 창의 "AI 종목 분석" 탭에서 종목과 질문 입력\n포트폴리오 전체 분석은 "포트폴리오" 탭에서 할 수 있어요.',
      },
      {
        q: 'AI 분석에서 어떤 정보를 알 수 있나요?',
        a: '주가 흐름 해석 · 거래량 평가 · 리스크 요인 등을 정리해 드려요.\n투자 판단은 직접 하셔야 하며, AI 답변이 틀릴 수 있어요.',
      },
      {
        q: 'AI 분석 결과가 오래 걸려요.',
        a: '답변을 만드는 데 10~30초 정도 걸릴 수 있어요.\nAI 분석은 1시간에 사용할 수 있는 횟수가 정해져 있고, 남은 횟수는 계정 설정 > AI 사용에서 볼 수 있어요.',
      },
      {
        q: 'AI 분석을 내 투자 성향에 맞출 수 있나요?',
        a: '계정 설정 > AI 사용에서 단기·장기·안정형 중 하나를 고르면, AI 분석이 그 성향에 맞춰 답해요.',
      },
    ],
  },
];

const NO_FAQ_ANSWER = '죄송해요. 해당 질문에 대한 답변을 준비 중이에요.\nAI 종목 분석 탭에서 더 자세한 분석을 받아보세요.';

export default function FloatingAiChat() {
  const [open,        setOpen]        = useState(false);
  const [mode,        setMode]        = useState('faq');
  const [openCat,     setOpenCat]     = useState(0);
  const [input,       setInput]       = useState('');
  const [faqMessages, setFaqMessages] = useState([]);
  const [aiMessages,  setAiMessages]  = useState([]);
  const [loading,     setLoading]     = useState(false);
  const bottomRef = useRef(null);
  const queryClient = useQueryClient();
  const { data: stocks = [] } = useStockPrices();

  const messages    = mode === 'faq' ? faqMessages : aiMessages;
  const setMessages = mode === 'faq' ? setFaqMessages : setAiMessages;

  const findFaqAnswer = (text) => {
    const normalize = (s) => s.replace(/[?？.。\s은는이가을를에서으로의하나요어디서어떻게]/g, '').toLowerCase();
    const t = normalize(text);
    if (!t) return NO_FAQ_ANSWER; // "?"처럼 조사·기호만 입력하면 빈 문자열이 된다

    let bestItem  = null;
    let bestScore = 0;

    for (const cat of FAQ_LIST) {
      for (const item of cat.items) {
        const q = normalize(item.q);
        if (q.includes(t) || t.includes(q)) return item.a;

        let score = 0;
        for (let i = 0; i <= t.length - 2; i++) {
          for (let len = 2; len <= Math.min(6, t.length - i); len++) {
            if (q.includes(t.slice(i, i + len))) { score += len; break; }
          }
        }
        const ratio = score / (t.length * 3);
        if (ratio > bestScore) { bestScore = ratio; bestItem = item; }
      }
    }

    if (bestScore >= 0.3 && bestItem) return bestItem.a;
    return NO_FAQ_ANSWER;
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleFaqClick = (item) => {
    setMessages(prev => [
      ...prev,
      { role: 'user', text: item.q },
      { role: 'ai',   text: item.a },
    ]);
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userText = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setInput('');
    setLoading(true);
    try {
      // 질문에 나온 종목의 사이트 시세를 함께 보낸다. 시세를 못 받아도 질문은 보낸다.
      const matches = await Promise.all(findMentionedStocks(userText, stocks).map(async stock => ({
        stock,
        history: await queryClient.fetchQuery({
          queryKey: QUERY_KEYS.stockDetail(stock.srtnCd),
          queryFn: () => fetchStockDetail(stock.srtnCd),
          staleTime: 60 * 1000,
        }).catch(() => []),
      })));
      const prompt = buildChatPrompt(userText, matches);
      const res = await api.post('/ai/analyze', { prompt }, { timeout: 60000 });
      const note = matches.length > 0
        ? `사이트 시세 반영: ${matches.map(m => m.stock.itmsNm).join(', ')}`
        : '사이트 시세에서 맞는 종목을 찾지 못해 일반 지식으로 답했어요.';
      setMessages(prev => [...prev, { role: 'ai', text: res.data.analysis || '분석 결과를 가져오지 못했어요.', note }]);
    } catch (err) {
      // 사용량 제한(429) 같은 서버 안내 문구가 있으면 그대로 보여준다.
      const text = err.response?.data?.message || 'AI 분석 요청에 실패했어요. 잠시 후 다시 시도해 주세요.';
      setMessages(prev => [...prev, { role: 'ai', text, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); handleSend(); }
  };

  const handleClear = () => setMessages([]);


  return (
    <div className={styles.container}>
      {open && (
        <div className={styles.panel}>

          <div className={styles.header}>
            <div className={styles.headerTitle}>
              <span className={styles.headerIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
                </svg>
              </span>
              <span>
                {mode === 'faq' ? '도움말' : 'AI 종목 분석'}
                <span className={styles.headerSub}>{mode === 'faq' ? '자주 묻는 질문은 바로 답해드려요' : '답변이 틀릴 수 있어요. 판단은 직접 하세요'}</span>
              </span>
            </div>
            <div className={styles.headerActions}>
              {messages.length > 0 && (
                <button type="button" className={styles.clearBtn} onClick={handleClear}>초기화</button>
              )}
              {/* 두 ✕ 모두 창만 닫는다(대화는 남음). 대화 지우기는 '초기화'로. */}
              <button type="button" className={styles.closeBtn} onClick={() => setOpen(false)} aria-label="도움말 닫기">✕</button>
            </div>
          </div>

          <div className={styles.modeTabs} role="tablist" aria-label="도움말 종류">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'faq'}
              className={`${styles.modeTab} ${mode === 'faq' ? styles.modeTabActive : ''}`}
              onClick={() => setMode('faq')}>
              자주 묻는 질문
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'ai'}
              className={`${styles.modeTab} ${mode === 'ai' ? styles.modeTabActive : ''}`}
              onClick={() => setMode('ai')}>
              AI 종목 분석
            </button>
          </div>

          <div className={styles.messages}>

            {mode === 'faq' && (
              <div className={styles.faqSection}>
                {messages.length === 0 && (
                  <div className={styles.faqEmpty}>
                    <p className={styles.faqEmptyTitle}>무엇이 궁금하신가요?</p>
                    <p className={styles.faqEmptyHint}>주제를 고르고 질문을 누르거나, 아래에 직접 입력하세요.</p>
                  </div>
                )}
                <div className={styles.chips} role="group" aria-label="질문 주제">
                  {FAQ_LIST.map((cat, ci) => (
                    <button
                      key={cat.category}
                      type="button"
                      aria-pressed={openCat === ci}
                      className={`${styles.chip} ${openCat === ci ? styles.chipActive : ''}`}
                      onClick={() => setOpenCat(ci)}>
                      {cat.category}
                    </button>
                  ))}
                </div>
                <div className={styles.faqList}>
                  {FAQ_LIST[openCat].items.map(item => (
                    <button key={item.q} type="button" className={styles.faqBtn} onClick={() => handleFaqClick(item)}>
                      {item.q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.length === 0 && mode === 'ai' && (
              <div className={styles.empty}>
                <span className={styles.emptyIcon}>✦</span>
                <p>종목명과 궁금한 점을 함께 입력해 보세요.</p>
                <p className={styles.emptyHint}>예: "삼성전자 매수 타이밍인가요?", "SK하이닉스 리스크 분석해줘"</p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`${styles.msg} ${msg.role === 'user' ? styles.userMsg : styles.aiMsg} ${msg.error ? styles.errorMsg : ''}`}>
                {msg.role === 'ai' && <span className={styles.aiLabel}>✦ AI</span>}
                <div className={styles.bubble}>
                  {msg.role === 'ai' ? renderMarkdown(msg.text, styles.para) : <p>{msg.text}</p>}
                </div>
                {msg.note && <p className={styles.dataNote}>{msg.note}</p>}
              </div>
            ))}

            {loading && (
              <div className={`${styles.msg} ${styles.aiMsg}`}>
                <span className={styles.aiLabel}>✦ AI</span>
                <div className={styles.bubble}>
                  <div className={styles.dots}><span /><span /><span /></div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {mode === 'ai' && (
            <div className={styles.inputBar}>
              <textarea
                className={styles.input}
                placeholder="종목명과 질문을 입력하세요... (예: 삼성전자 매수 타이밍인가요?)"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                disabled={loading}
              />
              <button
                className={styles.sendBtn}
                onClick={handleSend}
                disabled={loading || !input.trim()}>
                전송
              </button>
            </div>
          )}

          {mode === 'faq' && (
            <div className={styles.faqInputBar}>
              <input
                className={styles.faqInput}
                placeholder="직접 질문을 입력하세요..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && input.trim()) {
                    handleFaqClick({ q: input.trim(), a: findFaqAnswer(input) });
                    setInput('');
                  }
                }}
              />
              <button
                className={styles.sendBtn}
                onClick={() => {
                  if (!input.trim()) return;
                  handleFaqClick({ q: input.trim(), a: findFaqAnswer(input) });
                  setInput('');
                }}
                disabled={!input.trim()}>
                전송
              </button>
            </div>
          )}

        </div>
      )}

      <button
        type="button"
        className={`${styles.fab} ${open ? styles.fabOpen : ''}`}
        onClick={() => setOpen(p => !p)}
        aria-label={open ? '도움말 닫기' : '도움말 · AI 분석 열기'}
        aria-expanded={open}
        title="도움말 / AI 분석">
        {open ? '✕' : '✦'}
      </button>
    </div>
  );
}
