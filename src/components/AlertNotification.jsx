import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import useAlertSocket from '../hooks/useAlertSocket';
import useAlertStore from '../store/alertStore';
import { QUERY_KEYS } from '../hooks/useQueries';
import styles from '../styles/components/AlertNotification.module.css';

function buildNotificationText(data) {
  if (data.type === 'BIG_MOVE') {
    const isUp = Number(data.rate) > 0; // 서버 direction 은 'UP'/'DOWN' 이라 등락률 부호로 판단
    const sign = isUp ? '▲' : '▼';
    return {
      title: `${data.stockName} ${isUp ? '급등' : '급락'}`,
      body: `시가 대비 ${sign} ${Math.abs(Number(data.rate)).toFixed(2)}% · 종가 ${Number(data.close).toLocaleString()}원`,
    };
  }

  const isUp = data.alertType === 'ABOVE';
  return {
    title: `${data.stockName} 목표가 도달`,
    body: `현재가 ${Number(data.currentPrice).toLocaleString()}원 (목표 ${Number(data.targetPrice).toLocaleString()}원 ${isUp ? '이상' : '이하'})`,
  };
}

let alertSeq = 0;

export default function AlertNotification({ userId }) {
  const [alerts, setAlerts] = useState([]);
  const increment = useAlertStore((s) => s.increment);
  const queryClient = useQueryClient();

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useAlertSocket(userId, (data) => {
    const id = ++alertSeq;
    increment();
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.alerts }); // 헤더 알림 목록도 바로 갱신
    setAlerts((prev) => [...prev, { ...data, id }]);
    setTimeout(() => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }, 6000);

    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
      const { title, body } = buildNotificationText(data);
      new Notification(title, { body, icon: '/stock-logo.png' });
    }
  });

  const dismiss = (id) => setAlerts((prev) => prev.filter((a) => a.id !== id));

  if (alerts.length === 0) return null;

  return (
    <div className={styles['alert-notifications']} role="status" aria-live="polite">
      {alerts.map((alert) => {
        const isBigMove = alert.type === 'BIG_MOVE';
        const isUp = isBigMove ? Number(alert.rate) > 0 : alert.alertType === 'ABOVE';

        return (
          <div key={alert.id} className={`${styles['alert-toast']} ${isUp ? 'up' : 'down'}`}>
            <button type="button" className={styles['alert-toast-close']} onClick={() => dismiss(alert.id)} aria-label="알림 닫기">×</button>

            {isBigMove ? (
              <>
                <div className={styles['alert-toast-title']}>
                  {isUp ? '급등 알림' : '급락 알림'}
                </div>
                <div className={styles['alert-toast-body']}>
                  <span className={styles['alert-toast-highlight']}>{alert.stockName}</span> 시가 대비
                </div>
                <div className={`${styles['alert-toast-rate']} ${isUp ? 'up' : 'down'}`}>
                  {isUp ? '▲' : '▼'} {Math.abs(Number(alert.rate)).toFixed(2)}% 변동
                </div>
                <div className={styles['alert-toast-price']}>
                  종가 {Number(alert.close).toLocaleString()}원
                </div>
              </>
            ) : (
              <>
                <div className={styles['alert-toast-title']}>목표가 도달</div>
                <div className={styles['alert-toast-body']}>
                  <span className={styles['alert-toast-highlight']}>{alert.stockName}</span>이(가){' '}
                  {isUp ? '목표가 이상' : '목표가 이하'}으로
                </div>
                <div className={`${styles['alert-toast-body']} ${styles['alert-toast-body-mt']}`}>
                  현재가{' '}
                  <span className={styles['alert-toast-highlight']}>
                    {Number(alert.currentPrice).toLocaleString()}원
                  </span>
                  {' '}(목표 {Number(alert.targetPrice).toLocaleString()}원)
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
