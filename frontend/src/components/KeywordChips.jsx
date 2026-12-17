import { useState } from 'react';
import styles from './Components.module.css';

export function KeywordChips({ keywords }) {
  const [copied, setCopied] = useState(false);

  if (!Array.isArray(keywords) || keywords.length === 0) {
    return null;
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(keywords.join(', '));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className={styles.compareRow}>
      <div className={styles.compareRowHeader}>
        <div className={styles.compareRowTitle}>
          <span>Backend / Search Keywords</span>
          <span className={`${styles.badge} ${styles.badgeNew}`}>New</span>
        </div>
        <button type="button" className={styles.copyBtn} onClick={handleCopy}>
          {copied ? 'Copied!' : 'Copy all'}
        </button>
      </div>
      <div className={styles.compareSingle}>
        <div className={styles.chipsWrap}>
          {keywords.map((kw, idx) => (
            <span key={idx} className={styles.chip}>
              {kw}
            </span>
          ))}
        </div>
        <p className={styles.keywordDisclaimer}>
          AI-suggested high-intent phrases absent from the original listing (no live search-volume
          data).
        </p>
      </div>
    </div>
  );
}
