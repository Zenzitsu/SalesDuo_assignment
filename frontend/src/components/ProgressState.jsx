import styles from './Components.module.css';

export function ProgressState() {
  return (
    <div className={styles.progressCard} role="status" aria-live="polite">
      <div className={styles.progressHeader}>
        <span className={styles.spinner} aria-hidden="true" />
        <span>Fetching and optimizing, this can take a while...</span>
      </div>
      <ol className={styles.progressSteps}>
        <li>Fetching product details from Amazon (with fallback if blocked)</li>
        <li>Generating compliant title, highlights, bullets, description &amp; keywords via Groq</li>
        <li>Validating policy rules and saving a versioned run in backend memory</li>
      </ol>
    </div>
  );
}
