import { useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { API_BASE_URL } from '../config/env';
import { getAccessToken } from '../api/tokenStore';
import { ensureFreshAccessToken } from '../api/session';

const EMPTY_HEADERS = {};

// 접속(재접속 포함) 직전에 최신 액세스 토큰을 읽어 CONNECT 헤더에 넣는다.
// 토큰이 갱신된 뒤 재접속할 때 예전(만료된) 토큰을 보내지 않기 위해서다.
// 서버는 CONNECT 때 인증한 사용자로 채팅 보낸 사람과 개인 알림 대상을 정한다.
export function authConnectHeaders(baseHeaders = EMPTY_HEADERS) {
  const token = getAccessToken();
  return token ? { ...baseHeaders, Authorization: `Bearer ${token}` } : { ...baseHeaders };
}

export default function useStomp(topic, { connectHeaders = EMPTY_HEADERS, onMessage, onConnect, onDisconnect, onError, reconnectDelay = 5000, sockjsOptions } = {}) {
  const clientRef = useRef(null);
  const onMessageRef = useRef(onMessage);
  const onConnectRef = useRef(onConnect);
  const onDisconnectRef = useRef(onDisconnect);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onMessageRef.current = onMessage;
    onConnectRef.current = onConnect;
    onDisconnectRef.current = onDisconnect;
    onErrorRef.current = onError;
  }, [onMessage, onConnect, onDisconnect, onError]);

  useEffect(() => {
    if (!topic || !onMessage) return;
    const client = new Client({
      webSocketFactory: () => new SockJS(API_BASE_URL + '/ws', null, sockjsOptions),
      reconnectDelay,
      // 서버는 메시지마다 접속 토큰의 만료를 본다. 재접속 전에 곧 만료될 토큰이면 먼저 갱신한다.
      beforeConnect: async () => {
        await ensureFreshAccessToken();
        client.connectHeaders = authConnectHeaders(connectHeaders);
      },
      onConnect: () => {
        onConnectRef.current?.(client); // 개인 큐를 더 구독할 수 있게 client 를 넘긴다
        client.subscribe(topic, msg => onMessageRef.current?.(msg));
      },
      onDisconnect: (...args) => onDisconnectRef.current?.(...args),
      onWebSocketClose: (...args) => onDisconnectRef.current?.(...args),
      // 서버가 거절하면(로그인 만료, 구독할 수 없는 채널 등) ERROR 프레임의 message 헤더에 이유를 담아 보낸다.
      onStompError: frame => onErrorRef.current?.(frame.headers?.message || ''),
    });
    client.activate();
    clientRef.current = client;
    return () => client.deactivate();
  }, [connectHeaders, onMessage, reconnectDelay, sockjsOptions, topic]);

  return clientRef;
}
