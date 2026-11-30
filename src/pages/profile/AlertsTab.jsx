import { useDeleteAlert } from '../../hooks/useQueries';
import styles from '../../styles/pages/ProfilePage.module.css';

export default function AlertsTab({ alerts }) {
  const deleteAlertMutation = useDeleteAlert();

  const handleDeleteAlert = async (alertId) => {
    try {
      await deleteAlertMutation.mutateAsync(alertId);
    } catch {
      /* ignore */
    }
  };

  return (
    <>
      <div className="section-title">목표가 알림 ({alerts.length})</div>
      {alerts.length === 0 ? (
        <div className={styles['profile-empty']}>설정된 알림이 없습니다.</div>
      ) : (
        alerts.map(a => (
          <div
            key={a.alertId}
            className={`${styles['alert-manage-item']} ${styles[a.alertType === 'ABOVE' ? 'above' : 'below']}`}>
            <div>
              <p className={styles['alert-manage-name']}>{a.stockName}</p>
              <p className={styles['alert-manage-condition']}>
                <span className={a.alertType === 'ABOVE' ? 'up' : 'down'}>
                  {a.alertType === 'ABOVE' ? '▲ 이상' : '▼ 이하'}
                </span>
                &nbsp;{a.targetPrice?.toLocaleString()}원
                {a.isTriggered === 'Y' && (
                  <span className={styles['alert-manage-triggered']}>✓ 도달</span>
                )}
              </p>
            </div>
            <button className={styles['btn-alert-delete']} onClick={() => handleDeleteAlert(a.alertId)}>
              삭제
            </button>
          </div>
        ))
      )}
    </>
  );
}
