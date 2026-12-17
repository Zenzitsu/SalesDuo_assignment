import styles from './Components.module.css';

export function ErrorBanner({ error, onRetry, onOpenManual }) {
  if (!error) return null;

  return (
    <div className={styles.errorBanner} role="alert">
      <div>
        <div className={styles.errorCode}>{error.code}</div>
        <p className={styles.errorMessage}>{error.message}</p>
      </div>
      <div className={styles.errorActions}>
        {error.retryable && onRetry && (
          <button type="button" className={styles.secondaryBtn} onClick={onRetry}>
            Retry
          </button>
        )}
        {error.code === 'FETCH_BLOCKED' && onOpenManual && (
          <button type="button" className={styles.primaryBtn} onClick={onOpenManual}>
            Paste Listing Manually
          </button>
        )}
      </div>
    </div>
  );
}
