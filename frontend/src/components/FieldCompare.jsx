import { useState } from 'react';
import styles from './Components.module.css';

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  if (!text) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <button type="button" className={styles.copyBtn} onClick={handleCopy}>
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function renderContent(value, isList, maxPerItem) {
  if (isList) {
    const items = Array.isArray(value) ? value : [];
    if (items.length === 0) {
      return <span className={styles.emptyText}>None provided</span>;
    }
    return (
      <ul className={styles.bulletList}>
        {items.map((item, idx) => (
          <li key={idx}>
            <span>{item}</span>
            {maxPerItem && (
              <span
                className={`${styles.bulletChar} ${
                  item.length >= maxPerItem ? styles.charCountOver : ''
                }`}
              >
                {item.length} / {maxPerItem} chars
              </span>
            )}
          </li>
        ))}
      </ul>
    );
  }

  if (!value) {
    return <span className={styles.emptyText}>Not present on source page</span>;
  }

  return <div className={styles.colBody}>{value}</div>;
}

export function FieldCompare({
  title,
  leftLabel = 'Original',
  rightLabel = 'Optimized',
  leftValue,
  rightValue,
  isList = false,
  isNew = false,
  singleColumn = false,
  maxChars,
  maxItemChars,
}) {
  const rightTextForCopy = isList
    ? (Array.isArray(rightValue) ? rightValue.join('\n') : '')
    : rightValue || '';

  const leftCount = isList
    ? `${Array.isArray(leftValue) ? leftValue.length : 0} items`
    : `${(leftValue || '').length} chars`;

  const rightLen = isList
    ? Array.isArray(rightValue)
      ? rightValue.length
      : 0
    : (rightValue || '').length;

  const rightCount = isList
    ? `${rightLen} items`
    : maxChars
      ? `${rightLen} / ${maxChars} chars`
      : `${rightLen} chars`;

  const isOverLimit = Boolean(maxChars && !isList && rightLen > maxChars);

  return (
    <div className={styles.compareRow}>
      <div className={styles.compareRowHeader}>
        <div className={styles.compareRowTitle}>
          <span>{title}</span>
          {isNew && <span className={`${styles.badge} ${styles.badgeNew}`}>New</span>}
        </div>
        <CopyButton text={rightTextForCopy} />
      </div>

      {singleColumn ? (
        <div className={styles.compareSingle}>
          <div className={styles.colHeader}>
            <span className={styles.colLabel}>{rightLabel}</span>
            <span className={`${styles.charCount} ${isOverLimit ? styles.charCountOver : ''}`}>
              {rightCount}
            </span>
          </div>
          {renderContent(rightValue, isList, maxItemChars)}
        </div>
      ) : (
        <div className={styles.compareColumns}>
          <div className={styles.compareCol}>
            <div className={styles.colHeader}>
              <span className={styles.colLabel}>{leftLabel}</span>
              <span className={styles.charCount}>{leftCount}</span>
            </div>
            {renderContent(leftValue, isList)}
          </div>

          <div className={styles.compareCol}>
            <div className={styles.colHeader}>
              <span className={styles.colLabel}>{rightLabel}</span>
              <span className={`${styles.charCount} ${isOverLimit ? styles.charCountOver : ''}`}>
                {rightCount}
              </span>
            </div>
            {renderContent(rightValue, isList, maxItemChars)}
          </div>
        </div>
      )}
    </div>
  );
}
