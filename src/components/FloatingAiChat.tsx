import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api, { serverMessage } from '../api/axiosInstance';
import { QUERY_KEYS, fetchStockDetail, useStockPrices } from '../hooks/useQueries';
import { buildChatPrompt, findMentionedStocks } from '../utils/chatPrompt';
import { renderMarkdown } from '../utils/markdownLite';
import { FAQ_LIST, findFaqAnswer } from '../utils/faq';
import styles from '../styles/components/FloatingAiChat.module.css';

interface ChatMessage { role: 'user' | 'ai'; text: string; note?: string; error?: boolean }

export default function FloatingAiChat() {
  const [open,        setOpen]        = useState(false);
  const [mode,        setMode]        = useState<'faq' | 'ai'>('faq');
  const [openCat,     setOpenCat]     = useState(0);
  const [input,       setInput]       = useState('');
  const [faqMessages, setFaqMessages] = useState<ChatMessage[]>([]);
  const [aiMessages,  setAiMessages]  = useState<ChatMessage[]>([]);
  const [loading,     setLoading]     = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { data: stocks = [] } = useStockPrices();

  const messages    = mode === 'faq' ? faqMessages : aiMessages;
  const setMessages = mode === 'faq' ? setFaqMessages : setAiMessages;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleFaqClick = (item: { q: string; a: string }) => {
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
        : '사이트 시세에서 맞는 종목을 찾지 못해 일반 지식으로 답했습니다.';
      setMessages(prev => [...prev, { role: 'ai', text: res.data.analysis || '분석 결과를 가져오지 못했습니다.', note }]);
    } catch (err) {
      // 사용량 제한(429) 같은 서버 안내 문구가 있으면 그대로 보여준다.
      const text = serverMessage(err) || 'AI 분석 요청에 실패했습니다. 잠시 후 다시 시도해 주십시오.';
      setMessages(prev => [...prev, { role: 'ai', text, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); handleSend(); }
  };

  const handleClear = () => setMessages([]);

  return (
    <div className={styles.container} data-floating>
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
                <span className={styles.headerSub}>{mode === 'faq' ? '자주 묻는 질문은 바로 답해드립니다' : '답변이 틀릴 수 있습니다. 판단은 직접 하십시오'}</span>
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
                    <p className={styles.faqEmptyTitle}>무엇이 궁금하십니까?</p>
                    <p className={styles.faqEmptyHint}>주제를 고르고 질문을 누르거나, 아래에 직접 입력하십시오.</p>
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
                <p>종목명과 궁금한 점을 함께 입력해 보십시오.</p>
                <p className={styles.emptyHint}>예: "삼성전자 매수 타이밍입니까?", "SK하이닉스 리스크 분석해줘"</p>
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
                placeholder="종목명과 질문을 입력하십시오... (예: 삼성전자 매수 타이밍입니까?)"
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
                placeholder="직접 질문을 입력하십시오..."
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