import { Link } from 'react-router-dom';
import styles from './Components.module.css';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString();
}

export function HistoryList({ mode = 'products', items = [], onCompareVersion }) {
  if (items.length === 0) {
    return (
      <div className={`card ${styles.emptyState}`}>
        <p>
          {mode === 'products'
            ? 'No optimization runs yet. Optimize an ASIN to build your history.'
            : 'No saved runs found for this ASIN.'}
        </p>
      </div>
    );
  }

  if (mode === 'products') {
    return (
      <div className={styles.historyGrid}>
        {items.map((product) => (
          <div key={product.id} className={styles.historyItem}>
            <div className={styles.historyItemMain}>
              <div className={styles.historyTop}>
                <span className={`${styles.badge} ${styles.badgeAsin}`}>{product.asin}</span>
                <span className={styles.badge}>{product.marketplace}</span>
                <span className={styles.badge}>
                  {product.runCount} {product.runCount === 1 ? 'run' : 'runs'} (latest v
                  {product.latestVersion})
                </span>
                <span className={styles.badge}>source: {product.latestFetchSource}</span>
              </div>
              <div className={styles.historyTitle}>
                {product.latestTitle || 'Untitled product'}
              </div>
              <div className={styles.historyMeta}>Last run: {formatDate(product.lastRunAt)}</div>
            </div>
            <div className={styles.historyActions}>
              <Link
                className={styles.secondaryBtn}
                to={`/history/${product.asin}?marketplace=${encodeURIComponent(
                  product.marketplace
                )}`}
              >
                All versions
              </Link>
              {product.latestRunId && (
                <Link className={styles.primaryBtn} to={`/runs/${product.latestRunId}`}>
                  Latest run
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Version runs mode
  return (
    <div className={styles.historyGrid}>
      {items.map((run) => (
        <div key={run.id} className={styles.historyItem}>
          <div className={styles.historyItemMain}>
            <div className={styles.historyTop}>
              <span className={`${styles.badge} ${styles.badgeAsin}`}>v{run.version}</span>
              <span className={styles.badge}>{run.marketplace}</span>
              <span className={styles.badge}>source: {run.fetchSource}</span>
              <span className={styles.badge}>{run.modelName}</span>
            </div>
            <div className={styles.historyTitle}>{run.optimized.title}</div>
            <div className={styles.historyMeta}>{formatDate(run.createdAt)}</div>
          </div>
          <div className={styles.historyActions}>
            {run.previousRunId && onCompareVersion && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => onCompareVersion(run)}
              >
                Compare with v{run.version - 1}
              </button>
            )}
            <Link className={styles.primaryBtn} to={`/runs/${run.id}`}>
              Open run
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
